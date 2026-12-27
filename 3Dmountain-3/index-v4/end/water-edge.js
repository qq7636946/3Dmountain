/* 圓形水面開口（2026-12-25）：同一條水邊、同一個繪圖環境，用在兩個地方
   開場　open()　　載入畫面的深藍從中間張開一個圓洞，底下是已經在動的水下（或河谷）；開完就收起來，不再畫，畫布縮到 1 點把記憶體還回去。
   出場　leave(t)　0＝只剩地形 → 1＝整片海；跟著捲動，往前、往回、停在半路都可以。
   邊緣的顆粒、水紋、陽光閃點和速度曲線照首頁 page-turn.js；只有最細的顆粒改成平滑的，因為出場會停在半路，小方塊看得出來。
   點章節會讓 t 一格就從 0 跳到 1：這時自己用首頁的速度把水面打開，不會硬切。 */

const T = {
  rate: 1 / 950,        /* 出場：每毫秒最多開多少（跳章節時的速度，一般捲動不會碰到）*/
  open: 1250,           /* 開場：從深藍到整個打開（毫秒）*/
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

/* 載入畫面的底：和 ui.css 的 .cm-loader 同一組漸層，換手時看不出來 */
vec3 cover(vec2 u){ vec2 p=vec2(u.x,1.-u.y); float d=length((p-vec2(.5,.42))/vec2(1.2,.95)),g=length((p-vec2(.5,0.))/vec2(.7,.55));
  vec3 c=d<.46?mix(vec3(24.,54.,79.),vec3(16.,42.,66.),d/.46):mix(vec3(16.,42.,66.),vec3(10.,28.,47.),clamp((d-.46)/.54,0.,1.)); return mix(c,vec3(120.,170.,210.),.14*clamp(1.-g/.7,0.,1.))/255.; }
/* 俯視的海＝首頁下一段的那片海：顏色照原樣，只讓水面輕輕晃、整片很慢地漂；島的位置幾乎不動 */
vec3 above(vec2 p){ vec2 q=p*vec2(crop.x,1.), w=vec2(vnoise(q*31.+vec2(clock*.55,3.-clock*.2)),vnoise(q*31.+vec2(8.-clock*.3,clock*.6)))-.5; vec3 c=tap(p+(w*.0022+vec2(sin(clock*.083),cos(clock*.067))*.006)*life); float sea=smoothstep(.02,.16,c.b-c.r); return c*(1.+w.x*.16*sea*life); }
vec3 deep(vec3 c){ vec2 q=(v-vec2(.5,.52))/vec2(.62,.66); return c*mix(.80,1.,smoothstep(1.35,.35,length(q))); }

void main(){
  float dither=(hash(gl_FragCoord.xy*.37)-.5)/255.;
  if(full>.5){ C=vec4((rev>.5?cover(v):deep(above(fit(v))))+dither,1.); return; }
  vec2 asp=vec2(aspect,1.),q=(v-.5)*asp,qc=q-hole,cu=.5+hole/asp,wn=vec2(0.);
  float r=length(qc),live=1.-smoothstep(.88,1.,o),fw=mix(.03,.06,o),ang=atan(qc.y,qc.x+1e-6),cr=.5,grit=.5,L=0.;
  float n=.5*sin(ang*2.+clock*.31)+.3*sin(ang*3.-clock*.23+1.3)+.2*sin(ang*5.+clock*.41+2.1),ring=sin(r*80.-clock*2.6);
  float d=(ap-r*(1.+.07*n)-.006*ring*live)/fw,band=exp(-abs(d)/1.6)*live*born; bool near=abs(d)<9.;
  if(!near&&(rev>.5?d>0.:d<0.)){ C=vec4(0.); return; } /* 離邊緣夠遠、看得到底下的地方：完全不用算 */
  if(near){
    cr=vnoise(q*vec2(22.,14.)+vec2(clock*.2,-clock*.3))*.6+vnoise(q*vec2(55.,34.)-vec2(clock*.45,clock*.15))*.4;
    wn=vec2(vnoise(q*28.+vec2(clock*.35,0.)),vnoise(q*28.+vec2(4.7,clock*.3)))-.5;
    grit=vnoise(q*38.+vec2(0.,clock*.5))*.65+vnoise(q*120.-vec2(clock*.4,0.))*.35+(vnoise(q*260.)-.5)*.17;
  }
  if(rev>.5){ /* 開場：外面是深藍，被水光照亮；裡面什麼都不蓋 */
    float inner=smoothstep(0.,1.,d+(grit-.5)*1.1+(cr-.5)*.5),side=1.-inner,sd=max(0.,-d)*fw,wet=born*live,lit=wet*(.45+.8*cr);
    if(near){ float edge=inner*side*4.,close=exp(-abs(d)/.8),crest=smoothstep(.46,.74,cr);
      float sp=(spark(q,clock,vec2(150.,50.),0.)+.75*spark(q,clock*1.27,vec2(235.,78.),17.)+.6*blob(q,clock*.9,vec2(70.,46.),29.))*crest*(close*(.2+.8*side)+edge*.8);
      L=(sp*1.5+edge*smoothstep(.5,.85,cr)*.34+smoothstep(.45,.85,cr)*close*side*.10)*wet; }
    /* 水光照在深藍上：貼著洞口亮一點，往外很快暗下去，帶幾圈往外走的波紋 */
    vec3 c=cover(v)+vec3(.070,.165,.225)*exp(-sd/.042)*lit+vec3(.018,.050,.074)*exp(-sd/.20)*wet; c*=1.+.10*sin(r*105.-clock*6.)*exp(-sd/.085)*wet;
    float a=clamp(side+L*inner,0.,1.); C=vec4(min((c+dither)*side+vec3(.80,.91,1.)*L,vec3(a)),a); return;
  }
  vec2 fe=abs(v-.5); float bulge=mix(.22,0.,o)*smoothstep(0.,.15,.5-max(fe.x,fe.y)),z=sqrt(max(.06,1.-r*r/max(.0004,ap*ap)));
  vec3 c=above(fit(cu+(v-cu)*(1.+bulge*(2./(1.+z)-1.))+wn*.012*band/asp)); float glint=smoothstep(.42,.9,dot(c,vec3(.24,.57,.19)));
  float side=smoothstep(0.,1.,d+(grit-.5)*1.1+glint*.6+(cr-.5)*.5),land=1.-side;
  if(near){
    float edge=side*land*4.,crest=smoothstep(.44,.72,cr+.22*max(0.,ring)*band),zone=band*(.25+.75*side)+edge*.9;
    float sp=(spark(q,clock,vec2(150.,50.),0.)+.75*spark(q,clock*1.27,vec2(235.,78.),17.)+.6*blob(q,clock*.9,vec2(70.,46.),29.))*crest*zone;
    L=(sp*2.+smoothstep(.42,.82,cr)*band*.13+edge*smoothstep(.6,.85,cr)*.32+glint*glint*edge*.6+max(0.,ring)*band*land*.08)*born;
  }
  float a=clamp(side+(L+band*land*.2)*land,0.,1.);
  C=vec4(min((deep(c)+dither)*side+vec3(.80,.90,1.)*L+vec3(.03,.13,.23)*band*land*land*.2,vec3(a)),a);
}`;
const NAMES = ["hole", "crop", "aspect", "ap", "o", "clock", "rev", "born", "full", "life"];

export function createWaterEdge({ host = document.body, exitPicture, zIndex = 1, x = .5, y = .5 } = {}) {
  const doc = document, less = matchMedia("(prefers-reduced-motion: reduce)"), warn = e => console.warn("water-edge:", e?.message || e), wait = ms => new Promise(r => setTimeout(r, ms));
  /* E 開場的深藍（不用照片）、L 出場的海。want、cur＝佔多少（0 沒有、1 整片）：want 是外面要的，cur 是畫出來的 */
  const E = { rev: 1, crop: [1, 1, 0], cur: 0 }, L = { url: exitPicture, rev: 0, crop: [16 / 9, .97, 0], rgb: [54, 80, 104], want: 0, cur: 0, tex: null, img: null, asked: null };
  const at = { x, y }, box = { w: 1, h: 1, dpr: 1 };
  let lent = null, prog = null, pace = 1, gl = null, U = null, bound = null, begun = false, alive = false, dead = false, opening = false, shown = false, plainly = false, dirty = false, queued = false, raf = 0, anim = null, heard = -1e9, snap = 0, since = 0, late = false, movedAt = -1e9, drawnAt = -1e9, frame = -1;

  const el = doc.createElement("div"), cv = doc.createElement("canvas"), root = el.attachShadow({ mode: "open" }); el.setAttribute("aria-hidden", "true"); el.dataset.waterEdge = "";
  el.style.cssText = `position:fixed;left:0;right:0;top:0;bottom:0;height:100lvh;z-index:${zIndex};pointer-events:none;visibility:hidden;overflow:hidden;contain:strict`;
  cv.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%"; cv.width = cv.height = 1; root.append(cv); host.append(el);

  /* ---------- 準備：著色器先編好；海的照片等開場之後再拿 ---------- */
  async function build() {
    const p = gl.createProgram(), sh = [VS, FS].map((s, i) => { const k = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER); gl.shaderSource(k, s); gl.compileShader(k); gl.attachShader(p, k); return k; }); gl.linkProgram(p);
    const later = gl.getExtension("KHR_parallel_shader_compile"); while (later && !gl.isContextLost() && !gl.getProgramParameter(p, later.COMPLETION_STATUS_KHR)) await wait(12);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("shader: " + gl.getProgramInfoLog(p) + sh.map(k => gl.getShaderInfoLog(k)).join(""));
    sh.forEach(k => gl.deleteShader(k)); gl.useProgram(prog = p); U = Object.fromEntries(NAMES.map(k => [k, gl.getUniformLocation(p, k)])); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); bound = null;
  }
  async function load(s) {
    let im; try { const r = await fetch(s.url, { priority: "low" }); if (!r.ok) throw new Error(s.url + " " + r.status); im = await createImageBitmap(await r.blob(), { premultiplyAlpha: "none", colorSpaceConversion: "none" }); }
    catch (e) { warn(e); im = new ImageData(new Uint8ClampedArray([...s.rgb, 255]), 1, 1); } /* 照片沒來：用那片水的顏色，開口照樣能動 */
    while (opening) await wait(80); if (dead || !alive || gl.isContextLost()) return; const D = gl.TEXTURE_2D, t = gl.createTexture(); gl.bindTexture(D, t); bound = null;
    gl.texImage2D(D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(D); gl.texParameteri(D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (im.width > 1) s.crop[0] = im.width / im.height; im.close?.(); s.tex = t; if (cv.width > 1) { paint(L, .5); clear(); } touch(true); /* 先在看不到的地方畫一次，捲到的時候才不會頓 */
  }
  const sea = () => alive ? L.asked ||= load(L) : null;

  /* ---------- 大小：只在視窗改變時量一次；不用的時候畫布只有 1 點 ---------- */
  function measure(w = el.clientWidth, h = el.clientHeight) { if (!w || !h || w === box.w && h === box.h) return; box.w = w; box.h = h; if (lent) return lent(); if (cv.width > 1) size(); touch(true); }
  function size() {
    box.dpr = window.devicePixelRatio || 1; const k = Math.min(box.dpr, T.dpr, Math.sqrt(T.area / (box.w * box.h))), w = Math.max(2, Math.round(box.w * k)), h = Math.max(2, Math.round(box.h * k));
    if (gl && (cv.width !== w || cv.height !== h)) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
  }

  /* ---------- 畫一格；回傳洞口的半徑（畫面像素）---------- */
  function paint(s, c) {
    if (bound !== s) { bound = s; if (s.tex) gl.bindTexture(gl.TEXTURE_2D, s.tex); gl.uniform1f(U.rev, s.rev); }
    const a = box.w / box.h, t = s.rev ? 1 - c : c, far = Math.hypot((Math.abs(at.x - .5) + .5) * a, Math.abs(at.y - .5) + .5), k = t - .1035 * Math.sin(2 * Math.PI * t), ap = -.03 + (far * 1.07 + .19) * k; /* 首頁 page-turn.js 的 open() */
    gl.uniform2f(U.hole, (at.x - .5) * a, .5 - at.y); gl.uniform3f(U.crop, ...s.crop); gl.uniform1f(U.aspect, a); gl.uniform1f(U.full, c >= 1 ? 1 : 0); gl.uniform1f(U.o, Math.min(k, .9999)); gl.uniform1f(U.ap, ap);
    gl.uniform1f(U.born, Math.min(1, t * 10)); gl.uniform1f(U.life, less.matches ? 0 : 1); gl.uniform1f(U.clock, (performance.now() - since) / 1e3); gl.drawArrays(gl.TRIANGLES, 0, 3); return ap * box.h;
  }
  const clear = () => { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }, show = v => { if (v !== shown) { shown = v; el.style.visibility = v ? "visible" : "hidden"; } }, next = () => new Promise(r => requestAnimationFrame(r));

  /* ---------- 開場 ----------
     先把整片深藍畫好（和載入畫面同一個顏色；放在四周壓暗的那兩層上面，顏色才會一樣），下一格才呼叫 step(0) 讓載入畫面退開，再張開。step(t, 半徑) 每格叫一次。
     某一格慢了就等它，不會跳。回傳 false＝沒有 WebGL2 或減少動態，由外面自己淡出。 */
  async function open(step = () => { }, ms = T.open) {
    if (less.matches || !alive || opening || lent) return false; opening = true; el.style.zIndex = 12; size(); since = performance.now() - 2e4; E.cur = 1; paint(E, 1); show(true); await next(); await next();
    let t = 0, was = 0; step(0, 0);
    while (t < 1 && alive) { const f = await next(); if (was) t = Math.min(1, t + Math.min(34, f - was) / ms); was = f; if (document.hidden) t = 1; E.cur = 1 - t; if (alive) step(t, t < 1 ? paint(E, E.cur) : 1e5); }
    E.cur = 0; if (alive) { clear(); show(false); rest(); } el.style.zIndex = zIndex; opening = false; touch(true); return true;
  }
  const mend = () => { if (!alive || gl.isContextLost()) return; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE0); gl.useProgram(prog); gl.viewport(0, 0, cv.width, cv.height); bound = null; };
  const rest = () => { if (!shown && !opening && cv.width > 1) cv.width = cv.height = 1; };

  /* ---------- 不開洞的兩種情形 ----------
     減少動態：過一半時 0.24 秒淡入淡出。沒有 WebGL2、或繪圖環境被系統收走：照片跟著 t 直接淡 */
  function picture(v) { if (v && !L.img) { L.img = new Image; L.img.alt = ""; L.img.src = L.url; L.img.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover"; root.append(L.img); } if (L.img) L.img.style.display = v ? "" : "none"; cv.style.display = v ? "none" : ""; el.style.background = v ? `rgb(${L.rgb})` : ""; }
  function fade(first) {
    const soft = less.matches, on = L.want > (soft ? .5 : 0), to = on ? soft ? 1 : L.want * L.want * (3 - 2 * L.want) : 0; L.cur = L.want; plainly = true;
    if (on) { if (alive && L.tex) { size(); picture(false); paint(L, 1); } else picture(true); }
    if (!soft || first) { anim?.cancel(); anim = null; el.style.opacity = to; show(on); return; }
    if (+el.style.opacity === to && (shown || !to)) return; const from = shown ? +getComputedStyle(el).opacity : 0; anim?.cancel(); el.style.opacity = to; show(true); anim = el.animate([{ opacity: from }, { opacity: to }], { duration: 240 }); anim.onfinish = () => { anim = null; if (!to) show(false); };
  }

  /* ---------- 出場：什麼時候畫 ---------- */
  function run(f) {
    if (!begun || dead || opening || lent) return; const first = frame < 0 && !shown && drawnAt < 0;
    if (less.matches || !alive) { if (dirty) { dirty = false; frame = drawnAt = f; fade(first); } return; }
    if (plainly) { plainly = false; anim?.cancel(); anim = null; el.style.opacity = ""; picture(false); dirty = true; }
    if (L.want > 0) { sea(); size(); } if (!L.tex || !(L.want > 0 || L.cur > 0)) { if (shown) { clear(); show(false); } dirty = late = false; return; } /* 只剩地形：藏起來，也不再排下一格 */
    const d = L.want - L.cur, max = Math.min(34, f - movedAt) * T.rate * pace; if (d) { movedAt = f; L.cur = Math.abs(d) <= max ? L.want : L.cur + Math.sign(d) * max; dirty = true; }
    if (!L.cur) { if (shown) { clear(); show(false); } }
    else if (dirty || f - drawnAt >= T.gap && f - movedAt > 60) { /* 外面每格都在動 t 的時候，由那一次來畫 */
      if (window.devicePixelRatio !== box.dpr) size(); if (!shown) since = performance.now() - 2e4; paint(L, L.cur); drawnAt = frame = f; dirty = false; show(true);
      if (late) { late = false; anim = el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, easing: "ease-out" }); anim.onfinish = () => { anim = null; }; } /* 照片很晚才到：淡進來，不要突然蓋上 */
    }
    ask();
  }
  const clockOf = () => { const t = doc.timeline?.currentTime; return t == null ? performance.now() : +t; }, now = () => { const f = clockOf(); f === frame ? ask() : run(f); }, ask = () => { raf ||= requestAnimationFrame(() => { raf = 0; now(); }); };
  /* 同一格裡 center、leave 都設定完才畫：一格只畫一次，和地形同一格出現 */
  function touch(force) { dirty = true; if (force) frame = -1; if (!queued) { queued = true; queueMicrotask(() => { queued = false; now(); }); } }

  const lost = e => { e.preventDefault(); alive = false; U = bound = L.tex = L.asked = null; touch(true); }, back = () => build().then(() => { alive = true; touch(true); }).catch(warn), again = () => touch(true), seen = new ResizeObserver(r => measure(r[0].contentRect.width, r[0].contentRect.height));
  cv.addEventListener("webglcontextlost", lost); cv.addEventListener("webglcontextrestored", back); less.addEventListener?.("change", again); measure(); seen.observe(el);
  const ready = (async () => {
    try { gl = cv.getContext("webgl2", { alpha: true, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" }); if (!gl) throw new Error("no WebGL2, plain fade"); await build(); alive = true; size(); paint(E, .5); clear(); }
    catch (e) { warn(e); alive = false; }
    begun = true; touch(true);
  })();

  return {
    ready, open,
    enter() { },                                             /* 舊的進場（跟著捲動）已經改成 open()；留著名字，外面照叫沒有關係 */
    leave(t, quick = 1) { if (t !== t) return; pace = quick; const c = Math.min(1, Math.max(0, +t)), n = performance.now(); if (n - heard > 250) snap = n + 12; heard = n; /* 有一陣子沒叫了（剛開頁、截圖）：直接到位 */
      if (n < snap && L.cur !== c) L.cur = c; else if (L.want === c) return; late = c > 0 && !L.tex; L.want = c; touch(); },
    prepare(v) { if (lent) return; if (v) { sea(); if (alive && !opening) size(); } else if (!L.want && !L.cur) rest(); },   /* 快到海之前先把照片和畫布準備好；離開了就還回去 */
    center(px, py) { const nx = Math.min(1, Math.max(0, px / box.w)), ny = Math.min(1, Math.max(0, py / box.h)); if (opening || !(Math.abs(nx - at.x) + Math.abs(ny - at.y) > 2e-4)) return; at.x = nx; at.y = ny; if (L.want) touch(); },
    resize() { measure(); },
    dispose() { dead = true; cancelAnimationFrame(raf); anim?.cancel(); seen.disconnect(); less.removeEventListener?.("change", again); cv.removeEventListener("webglcontextlost", lost); gl?.getExtension("WEBGL_lose_context")?.loseContext(); el.remove(); },
    /* 借給選單的水底（ui/deep.js）：同一張畫布、同一個繪圖環境，不必多開一張。借走的時候這裡不畫；還回來就跟沒借過一樣 */
    canvas: cv, box: el, get gl() { return alive ? gl : null; }, mend,
    lend(sized, look = true) { if (!alive || dead || opening || shown || lent || less.matches) return false; lent = sized; if (look) show(true); return true; },
    back() { if (!lent) return; lent = null; if (alive) { mend(); clear(); } show(false); rest(); },
    get opening() { return opening; },
    get active() { return shown; },                          /* 畫面上看得到水 */
    get covered() { return shown && !opening && !anim && L.cur >= 1; }    /* 整個畫面都是海：底下的地形可以先不畫 */
  };
}
