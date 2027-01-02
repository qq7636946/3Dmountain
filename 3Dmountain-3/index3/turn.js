/* 2027-01-02 首頁 → 內頁無縫換頁：水裡放下一頁「只有背景」的那一張（data-turn-pic-bare）、滑到連結就先抓下一頁的 3D 檔案 */
/* 2026-12-30 首頁（index3.html）自己的一份，從 prototypes/home/page-turn.js 來。多了一件事：下一頁如果寫了 data-turn-pic（投資頁：page-turn2.js 那一版），
   水裡面直接就是下一頁的第一張圖，換過去的第一格也是同一張，中間不會黑、不會換顏色；從那一頁回來，水先是深的再打開。其他頁（最新消息）完全照舊。
   原本兩版交接的格式不同，投資頁收不到水面，等於直接打開，黑一秒多。 */
/* 2026-12-31 換頁不停住：下一頁的圖從按下那一刻起一直慢慢推近（PUSH），水打開、換網址、到了下一頁都是同一個動作，兩頁照同一個時鐘走；
   水邊一離開畫面就去換網址，不等整段演完再空等。數字只在這裡改，下一頁照紙條上的 z、c 接著演。 */
/* 首頁 ⇄ 分頁的轉場　2026-12-23，首頁到分頁的進退場
   去：文字先收起 → 從按下的按鈕張開一圈水面（和 news-earth.js makePass 同一條邊：顆粒、水紋、陽光閃點，數字一樣）→ 蓋滿才換頁。
   到：下一頁第一個畫面就是同一片靜止水面（<head> 裡那一小段放的 #turn-still）；下一頁自己的水畫好後呼叫 __TURN__.ready()，再出內容。
   回：分頁收到只剩水面 → 首頁停在原來的地方，水面從同一點打開，文字回來。瀏覽器自己的上一頁、下一頁也一樣。
   開關：html[data-page-turn]（首頁寫 "home"）；?turn=0 ＝ 一般連結。系統設定「減少動態」時改成 0.2 秒淡入淡出。
   新的分頁要做的事：
     1. <html data-page-turn>，<head> 裡放 <script defer src="…/prototypes/home/page-turn.js">，它的前面貼 head-snippet（和首頁那段一樣）。
     2. 自己的水（或第一個畫面）畫好時：window.__TURN__.ready()。沒有呼叫，4 秒後水面自己退開。
     3. 有自己的退場就設 window.__TURN_PAGE__ = { water:true, leave({to}) → Promise, still() → dataURL, enter({from}) }；沒設，離開時一樣由這裡張開水面。 */
(() => {
  "use strict";
  const W = window, doc = document, html = doc.documentElement, loc = location;
  if (W.__TURN__) return;
  /* 可以調的數字：時間是毫秒；words＝回首頁時水面打開到幾成文字回來；hold＝水面張到幾成，底下的 3D 先停住 */
  const T = { wait: 80, out: 1120, back: 1100, words: .55, hold: .3, still: 700, calm: 1500, page: 1200, giveUp: 15000, stuck: 5000, load: 1050, most: 3600 },
    PUSH = { from: 1.105, rest: 1.046, ms: 1000, ease: [.25, .46, .45, .94], drift: .016, ms3: 3000, ms2: 3600, ease2: [.35, .12, .4, 1], out: 1.1 }, /* 按下去從 from 推到 rest（ms、ease），下一頁 rest → 剛好（ms2、ease2）；drift、ms3＝網路慢、還沒換過去時慢慢漂；out＝水邊離開畫面多遠就換網址 */
    PIC = "images/news/sea.webp"; /* 水面照片（網站根目錄）*/
  const MODE = /[?&]turn=0(&|$)/.test(loc.search) ? null : html.getAttribute("data-page-turn"), ON = MODE !== null, HOME = MODE === "home", KEY = "fi-turn",
    DIR = loc.pathname.replace(/[^/]*$/, ""), HERE = loc.pathname.slice(DIR.length) || "index.html", less = matchMedia("(prefers-reduced-motion: reduce)"),
    raf = W.requestAnimationFrame.bind(W), caf = W.cancelAnimationFrame.bind(W), next = () => new Promise(r => raf(r)), sleep = ms => new Promise(r => setTimeout(r, ms)),
    $ = id => doc.getElementById(id), path = u => new URL(u, loc.href).pathname, name = p => p.split("/").pop(), warn = e => console.warn("page-turn:", e);
  let came = W.__TURN_IN__ || null, busy = false, state = "", stuck = 0;

  /* ---------- the water and its edge: news-earth.js makePass, the dv branch with the H13D numbers. rev: the page inside, the water outside ---------- */
  const VS = `#version 300 es
out vec2 v;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);v=p*.5+.5;gl_Position=vec4(p,0.,1.);}`, FS = `#version 300 es
precision highp float;in vec2 v;out vec4 C;uniform sampler2D sea;uniform float aspect,ap,o,clock,rev,born,zm;uniform vec2 hole;uniform vec3 art;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
float spark(vec2 q,float t,vec2 sc,float s){q=mat2(.819,.574,-.574,.819)*q;vec2 g=q*sc;g.x+=g.y*.3;vec2 i=floor(g);float h=hash(i+s);
vec2 d=(fract(g)-.5-(vec2(hash(i+s+3.1),hash(i+s+7.7))-.5)*.5)/vec2(.17,.19+.14*h);return exp(-dot(d,d))*pow(max(0.,sin(t*(1.7+2.6*h)+h*41.)),3.)*step(.42,h);}
float blob(vec2 q,float t,vec2 sc,float s){vec2 g=q*sc,i=floor(g);float h=hash(i+s);
vec2 d=(fract(g)-.5-(vec2(hash(i+s+2.3),hash(i+s+5.9))-.5)*.45)/vec2(.11,.15);return exp(-dot(d,d))*pow(max(0.,sin(t*(1.2+1.8*h)+h*23.)),3.)*step(.7,h);}
vec3 pic(vec2 u){float pa=art.y;vec2 p=u-.5;p*=aspect>pa?vec2(1.,pa/aspect):vec2(aspect/pa,1.);if(art.x<.5)p=p*.90+vec2(0.,.016);p/=zm;p+=.5;return texture(sea,vec2(p.x,1.-p.y)).rgb;}
vec3 deep(vec3 c){if(art.z<=0.)return c;vec3 c0=c;vec2 q=(v-vec2(.5,.52))/vec2(.62,.66);c=pow(c,vec3(1.66,1.50,1.42))*vec3(.74,.92,.98);
return mix(c0,mix(c,vec3(.010,.040,.075),.42*smoothstep(1.15,0.,length(q))+.30*smoothstep(.78,1.,v.y)+.22*smoothstep(.24,0.,v.y)),art.z);}
void main(){
if(o>=1.){C=rev>.5?vec4(0.):vec4(deep(pic(v)),1.);return;}
vec2 asp=vec2(aspect,1.),q=(v-.5)*asp,qc=q-hole,cu=.5+hole/asp,wn=vec2(0.);
float r=length(qc),live=1.-(rev>.5?smoothstep(.88,1.,o):smoothstep(.80,.92,o)),fw=mix(.03,.06,o),ang=atan(qc.y,qc.x),cr=.5,grit=.5,L=0.;
float n=.5*sin(ang*2.+clock*.31)+.3*sin(ang*3.-clock*.23+1.3)+.2*sin(ang*5.+clock*.41+2.1),ring=sin(r*80.-clock*2.6);
float d=(ap-r*(1.+.07*n)-.006*ring*live)/fw,band=exp(-abs(d)/1.6)*live*born;bool near=abs(d)<9.;
if(near){cr=vnoise(q*vec2(22.,14.)+vec2(clock*.2,-clock*.3))*.6+vnoise(q*vec2(55.,34.)-vec2(clock*.45,clock*.15))*.4;
wn=vec2(vnoise(q*28.+vec2(clock*.35,0.)),vnoise(q*28.+vec2(4.7,clock*.3)))-.5;
grit=vnoise(q*38.+vec2(0.,clock*.5))*.65+vnoise(q*120.-vec2(clock*.4,0.))*.35;}
vec2 fe=abs(v-.5);float bulge=mix(.22,0.,rev>.5?o:min(1.,o/.92))*smoothstep(0.,.15,.5-max(fe.x,fe.y)),z=sqrt(max(.06,1.-r*r/max(.0004,ap*ap)));
vec2 u=rev>.5?v+(qc/max(r,.001))*ring*.006*band/asp+wn*.016*band/asp:cu+(v-cu)*(1.+bulge*(2./(1.+z)-1.))+wn*.012*band/asp;
vec3 raw=pic(1.-abs(1.-abs(u)));float glint=smoothstep(.42,.9,dot(raw,vec3(.24,.57,.19)));
float inner=smoothstep(0.,1.,d+(grit-.5)*1.1+(hash(floor(q*260.))-.5)*.12+glint*(rev>.5?-.6:.6)+(cr-.5)*.5),side=rev>.5?1.-inner:inner,land=1.-side;
if(near){float edge=inner*(1.-inner)*4.,crest=smoothstep(.44,.72,cr+.22*max(0.,ring)*band),zone=band*(.25+.75*side)+edge*.9;
float sp=(spark(q,clock,vec2(150.,50.),0.)+.75*spark(q,clock*1.27,vec2(235.,78.),17.)+.6*blob(q,clock*.9,vec2(70.,46.),29.))*crest*zone;
L=(sp*2.+smoothstep(.42,.82,cr)*band*.13+edge*smoothstep(.6,.85,cr)*.32+glint*glint*edge*.6+max(0.,ring)*band*(1.-inner)*.08)*born;}
float a=clamp(side+(L+band*land*.2)*land,0.,1.);
C=vec4(min(deep(raw)*side+vec3(.80,.90,1.)*L+vec3(.03,.13,.23)*band*land*land*.2,vec3(a)),a);}`;
  /* (the wet shade beside the edge takes the water's colour: a neutral one looked brown on the grey-blue clouds) */

  /* ---------- the cover: one small canvas, made ahead of the click, its memory given back afterwards ---------- */
  let host, cv, gl = null, prog, U = null, tex = null, box, art = null, dark = 1, warming = null, still = "", stillOf = "", at = [.5, .5];
  const SEA = { own: true, src: DIR + (innerWidth < innerHeight * .8 ? "images/news/article-sea-tall.webp" : "turn/news.webp?v=1") }, ready = () => !!(gl && U && tex && tex.of === art) && !gl.isContextLost(), idle = () => busy || new Promise(r => W.requestIdleCallback ? requestIdleCallback(r, { timeout: 400 }) : setTimeout(r, 60));
  function makeGL() {
    cv = doc.createElement("canvas"); cv.width = cv.height = 1; cv.style.cssText = "display:block;width:100%;height:100%";
    gl = cv.getContext("webgl2", { antialias: false, depth: false, powerPreference: "high-performance" }); if (!gl) throw "no WebGL2";
    /* in a shadow root: the homepage's chapter bar takes its small picture from the last big canvas it finds in the page */
    host = doc.createElement("div"); host.id = "page-turn"; host.setAttribute("aria-hidden", "true"); host.attachShadow({ mode: "open" }).append(cv); doc.body.append(host);
    cv.addEventListener("webglcontextlost", () => { host.remove(); gl = U = tex = null; });
    prog = gl.createProgram(); [VS, FS].forEach((s, i) => { const x = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(prog, x); }); gl.linkProgram(prog);
  }
  async function linked() {
    const x = gl.getExtension("KHR_parallel_shader_compile"); while (x && !gl.getProgramParameter(prog, x.COMPLETION_STATUS_KHR)) await sleep(20);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw gl.getProgramInfoLog(prog) + gl.getAttachedShaders(prog).map(s => gl.getShaderInfoLog(s));
    gl.useProgram(prog); const u = {}; for (const k of ["aspect", "ap", "o", "clock", "rev", "born", "hole", "art", "zm"]) u[k] = gl.getUniformLocation(prog, k); U = u;
  }
  async function picture() {
    const im = await createImageBitmap(await art.blob, { premultiplyAlpha: "none", colorSpaceConversion: "none" }), D = gl.TEXTURE_2D, t = gl.createTexture();
    gl.bindTexture(D, t); gl.texImage2D(D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.texParameteri(D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.generateMipmap(D); art.k = im.width / im.height; im.close(); if (tex) gl.deleteTexture(tex); tex = t; tex.of = art; stillOf = "";
  }
  function size(max = 1e5) { /* ≤ 1.25 pixels per CSS pixel and ≤ 2.2 MP */
    box = host.getBoundingClientRect(); const k = Math.min(W.devicePixelRatio || 1, 1.25, Math.sqrt(2.2e6 / (box.width * box.height)), max / box.width), w = Math.round(box.width * k), h = Math.round(box.height * k);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  }
  /* 推近：畫布和圖片（CSS）用同一條曲線、同一個起點，換手的時候看不出來 */
  let since = 0, leg, rim = 0; const bez = ([a, b, c, d]) => t => { if (t <= 0 || t >= 1) return Math.min(1, Math.max(0, t)); let p = t; for (let i = 0; i < 8; i++) { const q = 1 - p, x = 3 * q * q * p * a + 3 * q * p * p * c + p * p * p - t; p -= x / (3 * q * q * a + 6 * q * p * (c - a) + 3 * p * p * (1 - c)); } const q = 1 - p; return 3 * q * q * p * b + 3 * q * p * p * d + p * p * p; }, c1 = bez(PUSH.ease), c2 = bez(PUSH.ease2), mix = (a, b, k) => a + (b - a) * k,
    /* 兩段：這一頁 from → rest，一換網址剛好慢到幾乎停住（之後只剩 drift 慢慢漂）；下一頁從那個大小接著慢慢起步。換網址那 0.1～0.3 秒畫面會停，兩邊都慢，就不會跳（2027-01-02） */
    out = t => t < PUSH.ms ? mix(PUSH.from, PUSH.rest, c1(t / PUSH.ms)) : Math.max(PUSH.rest - PUSH.drift, PUSH.rest - PUSH.drift * (t - PUSH.ms) / PUSH.ms3), go2 = a => t => mix(a, 1, c2(t / PUSH.ms2)),
    zoom = () => since ? leg(performance.now() - since) : 1,
    KEYS = [[[{ transform: `scale(${PUSH.from})`, easing: `cubic-bezier(${PUSH.ease})` }, { transform: `scale(${PUSH.rest})`, offset: PUSH.ms / (PUSH.ms + PUSH.ms3) }, { transform: `scale(${PUSH.rest - PUSH.drift})` }], { duration: PUSH.ms + PUSH.ms3, fill: "both" }]],
    KEYS2 = () => [[[{ transform: `scale(${zoom()})` }, { transform: "scale(1)" }], { duration: PUSH.ms2, fill: "both", easing: `cubic-bezier(${PUSH.ease2})` }]], from2 = z => +/scale\(([\d.]+)/.exec(z?.[0]?.[0]?.[0]?.transform)?.[1] || 1;
  function paint(o, rev, ap = 0, born = 0) {
    const a = box.width / box.height, u = { aspect: [a], o: [o], rev: [rev], ap: [ap], born: [born], clock: [20 + performance.now() / 1e3 % 600], hole: [(at[0] - .5) * a, .5 - at[1]], art: [+art.own, art.own ? art.k : 16 / 9, dark], zm: [zoom()] };
    gl.viewport(0, 0, cv.width, cv.height); for (const k in u) gl[`uniform${u[k].length}f`](U[k], ...u[k]); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  /* t 0…1: slow start, quick middle, soft landing. The opening ends beyond the farthest corner, by then the lens and the rings have died out */
  function open(t, rev) {
    const a = box.width / box.height, far = Math.hypot((Math.abs(at[0] - .5) + .5) * a, Math.abs(at[1] - .5) + .5), k = t - .1035 * Math.sin(2 * Math.PI * t), r = -.03 + (far * 1.07 + .19) * k;
    paint(t >= 1 ? 1 : Math.min(k, .9999), rev, r, Math.min(1, t * 10)); rim = r; return r / far;
  }
  async function makeStill() { /* the last frame as a small picture (≤ 1600 wide, ≤ 300 KB), encoded beside the page */
    if (art.own) { still = stillOf = art.src; return; } const key = box.width + "x" + box.height; if (stillOf === key) return; /* 下一頁的圖：直接用檔案，不用再存一次 */
    for (const [k, q] of [["image/webp", .9], ["image/jpeg", .8], ["image/jpeg", .5]]) {
      size(1600); paint(1, 0); const got = new Promise(r => cv.toBlob(r, k, q)); size(); paint(1, 0); const b = await got; if (b?.type !== k) continue;
      const s = await new Promise(r => { const f = new FileReader; f.onload = () => r(f.result); f.readAsDataURL(b); }); if (s.length < 3e5) { still = s; stillOf = key; return; }
    }
  }
  const load = a => a.blob ||= fetch(a.src).then(r => { if (!r.ok) throw r.status + " " + a.src; return r.blob(); }).catch(e => { a.blob = null; throw e; });
  /* 這個連結的水裡放哪一張圖：下一頁有寫就用它的，沒有就是海面 */
  const arts = new Map(), artOf = u => { let a = arts.get(u.pathname); if (!a) arts.set(u.pathname, a = fetch(u.pathname + u.search, { priority: "low" }).then(r => r.text()).then(t => {
    const h = t.match(/<html[^>]*>/)?.[0] || "", g = n => h.match(new RegExp(`\\b${n}="([^"]+)"`))?.[1], n = "data-turn-pic" + (g("data-turn-pic-bare") ? "-bare" : ""), p = innerWidth < innerHeight * .8 && g(n + "-m") || g(n), deep = (t.match(new RegExp(`<meta name="turn-files${Math.min(innerWidth, innerHeight) < 600 ? "-m" : ""}" content="([^"]*)"`))?.[1] || "").split(" ").filter(Boolean).map(f => new URL(f, u.href).href); if (!p) return SEA;
    const x = ext(h, { own: true, page: u.href, src: new URL(p, u.href).href, deep, more: [...t.matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)="([^":]+\.(?:js|css)[^"]*)"/g)].map(m => new URL(m[1], u.href).href) }); load(x).catch(warn); return x;
  }).catch(e => { arts.delete(u.pathname); warn(e); return SEA; })); return a; };
  const warm = u => warming ||= (async () => {
    art = u ? await artOf(u) : art || SEA; dark = art.own ? 0 : 1;
    if (!ready()) {
      const got = load(art); if (!gl) { await idle(); makeGL(); }
      await got; if (!U) await linked(); await idle(); await picture(); await idle();
    }
    size(); if (!busy) await makeStill(); /* also the first draw, out of sight */
  })().catch(warn).finally(() => { warming = null; });
  function cool() { if (busy || state || warming || !gl) return; gl.deleteTexture(tex); tex = null; cv.width = cv.height = 1; }

  /* ---------- the page underneath ---------- */
  let held = null, last = 0, gone = false, muted = false, road; const kept = new Map();
  function hold(v) { /* its own animation frames wait while the water covers it, and go on afterwards */
    if (v === !!held) return;
    if (v) { held = W.requestAnimationFrame; W.requestAnimationFrame = f => { kept.set(--last, f); return last; }; W.cancelAnimationFrame = i => { kept.delete(i) || caf(i); }; }
    else { W.requestAnimationFrame = held; held = null; raf(t => { for (const [i, f] of kept) { kept.delete(i); try { f(t); } catch (e) { warn(e); } } }); }
  }
  function words(out) { /* the news words lift out of their masks, and come back the same way */
    const n = $("news-earth"), c = n?.classList; if (out ? !c?.contains("is-copy") : !gone) return;
    gone = out; if (out) c.add("is-turn"); else setTimeout(() => c.remove("is-turn"), 1600); c.toggle("is-past", out); c.toggle("is-copy", !out);
  }
  function sound(off) { const b = doc.querySelector(".fi-sound"), on = b?.getAttribute("aria-pressed") === "true"; if (off ? on : muted && !on) b.click(); muted = off && on; }
  /* nothing answers while the water moves. The homepage listens from the start, so that this comes before its own listeners */
  const stop = e => { if (!busy || !e.isTrusted) return; e.stopImmediatePropagation(); if (e.cancelable && e.type !== "keydown") e.preventDefault(); };
  const guard = v => { for (const k of ["wheel", "touchstart", "touchmove", "touchend", "pointerdown", "mousedown", "keydown", "click"]) W[v ? "addEventListener" : "removeEventListener"](k, stop, { capture: true, passive: false }); };
  function lock(v) { if (v === busy) return; busy = v; if (!HOME) return guard(v); if (v) road = W.__WHY_ROAD_WHEEL__; W.__WHY_ROAD_WHEEL__ = v ? null : road; }

  /* ---------- the two halves on this page ---------- */
  const play = (ms, fn) => new Promise(done => { /* a slow frame holds the move for a moment, it never jumps */
    let t = 0, was = 0, over = false; let late; const end = () => { if (!over) { over = true; clearTimeout(late); fn(1); done(); } }; late = setTimeout(end, 500);      /* 半秒內一格都畫不出來（顯示卡正忙）：不等了，直接往下走 */
    raf(function step(now) { if (over) return; if (!was) { clearTimeout(late); late = setTimeout(end, ms * 2 + 1500); } if (was) t += Math.min(34, now - was) / ms; was = now; if (t >= 1) return end(); fn(t); raf(step); });
  });
  /* 從下一頁回來的時候，那一頁最後是一片深水：這裡的第一格也是，再從它打開 */
  const NAVY = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
  function layer() { /* the same picture as a plain image under the canvas: the page stays covered even if the canvas is lost while it waits */
    let i = $("turn-still"); if (!i) { i = new Image; i.id = "turn-still"; i.alt = ""; i.decoding = "sync"; doc.body.append(i); }
    if (still) i.src = still; return i;
  }
  const fade = async (i, a, b, ms) => { i.style.opacity = a; await next(); i.style.transition = `opacity ${ms}ms linear`; await next(); i.style.opacity = b; await sleep(ms + 30); };
  async function cover(x, y, u, soon, home) {   /* home（2027-01-01）：要去的就是上一頁，它還停在原來的地方，兩邊都用海面 */
    state = "covering"; since = 0; words(true); sound(true); const t0 = performance.now(); if (home && warming) await warming; art = home ? SEA : await Promise.race([artOf(u), sleep(700)]) || SEA; dark = art.own ? 0 : 1; if (!ready()) { if (warming) await Promise.race([warming, sleep(600)]); if (!ready()) await Promise.race([warm(home ? null : u), sleep(art.own ? 900 : 400)]); }
    if (ready()) { size(); at = [x / box.width, y / box.height]; }
    if (less.matches || !ready()) { if (ready() || art.own) await makeStill(); const i = layer(); if (art.own) { i.style.opacity = 0; await i.decode().catch(() => { }); } await fade(i, 0, 1, art.own ? 320 : 200); }
    else {
      if (art.own && art !== SEA) early(art); await sleep(T.wait + t0 - performance.now()); open(0, 0); host.style.visibility = "visible";
      let i = null, seen = null; if (art.own) { still = stillOf = art.src; since = performance.now(); leg = out; i = layer(); i.style.opacity = 0; i.animate(...KEYS[0]).startTime = since; seen = i.decode().catch(() => { }); }   /* 圖先在背後解好，還是透明的；水蓋滿才放出來 */
      await play(T.out, t => { const far = open(t, 0); if (far > T.hold) hold(true); if (i && far > PUSH.out && i.style.opacity) { i.style.opacity = ""; soon?.(seen); } }); if (!i) { await next(); await makeStill(); i = layer(); } await seen; await next(); await next(); if (art.own && gl) host.style.visibility = "";
    }
    state = "covered";
  }
  async function uncover() {
    clearTimeout(stuck); state = "opening"; lock(true); const i = $("turn-still"), soft = less.matches; if (!soft) { if (warming) await warming; art = SEA; if (!ready()) await Promise.race([warm(), sleep(700)]); }
    const go = !soft && ready(); if (go) { dark = 0; since = 0; size(); open(0, 1); host.style.visibility = "visible"; await next(); await next(); i?.remove(); } SH?.shown?.(); /* 同一片海面接著打開（2027-01-01） */
    hold(false); sound(false); for (let n = 0; n < 4; n++) await next(); /* the scene is running again */
    if (go) await play(T.back, t => { if (open(t, 1) > T.words) words(false); }); else { words(false); if (gl) host.style.visibility = ""; if (i) await fade(i, 1, 0, soft ? 200 : 600); }
    words(false); if (gl) host.style.visibility = ""; i?.remove(); state = ""; came = take() || came; lock(false); setTimeout(cool, 1500); /* (the note of the page before can arrive a moment after pageshow) */
  }

  /* ---------- to another page ---------- */
  /* 投資頁那一版（page-turn2.js）讀的紙條：u ＝ 第一格要放的圖；less、c 很久以前 ＝ 圖已經停好，不用再接著縮放 */
  const hand2 = a => { try { for (const k of ["-p", "-x"]) sessionStorage.removeItem(KEY + k); sessionStorage.setItem(KEY, JSON.stringify({ t: Date.now(), from: HERE, c: Date.now() - 1e5, dir: "fwd", less: 1, u: a.src, move: a.move, fl: a.fl, ...since && { r: 1, c: Date.now(), z: KEYS2() } })); } catch (e) { warn(e); } };
  const hand = (s, b) => { for (const k of [s, ""]) try { sessionStorage.setItem(KEY, JSON.stringify({ t: Date.now(), from: HERE, s: k, b })); return; } catch { } }; /* b: the browser's own button, this page had no time to leave */
  const take = () => { try { const k = JSON.parse(sessionStorage.getItem(KEY)); sessionStorage.removeItem(KEY); return k && k.from !== HERE && Date.now() - k.t < 15e3 ? k : null; } catch { return null; } };
  const before = url => { const n = W.navigation, i = n?.currentEntry?.index; return i >= 0 ? i > 0 && path(n.entries()[i - 1].url) === path(url) : history.length > 1 && !!doc.referrer && path(doc.referrer) === path(url); };
  const leave = (url, back) => { if (back && before(url)) history.back(); else loc.href = url; }, page = () => W.__TURN_PAGE__, enter = () => { try { page()?.enter?.({ from: came?.from || "" }); } catch (e) { warn(e); } };
  const again = () => { state = ""; lock(false); enter(); };
  /* ---------- 在同一個視窗裡接下一頁（turn/water.js）---------- */
  const SH = W.__FI_SHELL__, ext = (n, a) => { a.soft = /\bdata-turn-seamless\b/.test(n); const tall = innerWidth < innerHeight * .8, q = k => n.match(new RegExp(`\\b${k}="([^"]+)"`))?.[1], mv = tall && q("data-turn-move-m") || q("data-turn-move"); if (mv) a.move = new URL(mv, a.page).href; a.fl = (q("data-turn-flow") || "").split(",").map(Number); a.title = (n.match(/<title>([^<]*)/)?.[1] || "").replace(/&amp;/g, "&"); a.get = () => load(a); return a; };
  const open1 = () => !!doc.querySelector('[aria-controls="cm-menu"][aria-expanded="true"]'); let dwell = 0;
  const ahead2 = (u, now) => { if (!SH?.can || busy || SH.isPrev(u.href)) return; clearTimeout(dwell); const f = () => artOf(u).then(a => { if (!a.soft || busy) return; W.__WATER__.layer.pic(a); load(a).catch(() => { }).then(() => { if (!busy) SH.prepare(a, HERE); }); }); now ? f() : dwell = setTimeout(() => open1() && f(), 140); };
  async function same(url, x, y) {
    if (!SH?.can || SH.isPrev(url.href)) return false; clearTimeout(dwell); words(true); sound(true); const a = await Promise.race([artOf(url), sleep(1100)]); if (!a?.soft) return false; state = "covering"; since = 0; at = [x / innerWidth, y / innerHeight];
    return SH.go(a, { water: W.__WATER__.layer, x, y, from: HERE, loaded: load(a), ms: T.out, wait: T.wait, holdAt: T.hold, hold: () => hold(true), words: () => { }, done: () => { state = "covered"; hold(true); } });
  }
  async function go(to, { x = innerWidth / 2, y = innerHeight / 2, back } = {}) {
    const url = new URL(to, loc.href).href; if (busy) return; if (!ON) return leave(url, back);
    lock(true); if (!(back && before(url)) && await same(new URL(url), x, y)) return; let s = still;
    if (page()?.water) {
      state = "left"; s = ""; try { await Promise.race([page().leave?.({ to: name(path(url)) }), sleep(T.page)]); s = page().still?.(); } catch (e) { warn(e); }
    }
    let left = false; const off = () => { if (left) return; left = true; if (art?.own && art !== SEA) hand2(art); else if (art?.own) { } else hand(s || came?.s || ""); stuck = setTimeout(() => state === "left" ? again() : uncover(), T.stuck); leave(url, back); };
    if (state !== "left") { await Promise.race([cover(x, y, new URL(url), seen => seen.then(() => { state = "covered"; off(); }), back && before(url)), sleep(T.most)]); s = still; }
    off();
  }

  /* ---------- arriving, and coming back through the browser's memory ---------- */
  let told = null, late = 0;
  /* 從內頁來（2027-01-01）：水下的 3D 連續幾格都順了，第一張圖才化開 */
  const calm = () => new Promise(ok => { let n = 0, was = 0, over = false; const end = () => { if (!over) { over = true; clearTimeout(stop); ok(); } }, stop = setTimeout(end, T.calm); raf(function f(t) { if (over) return; n = was && t - was < 34 ? n + 1 : 0; was = t; n >= 6 ? end() : raf(f); }); });
  const arrived = () => { clearTimeout(late); return told ||= (async () => { if ($("turn-still")) await calm(); enter(); const i = $("turn-still"); if (i) { await fade(i, 1, 0, T.still); i.remove(); } })(); };
  /* 從內頁回首頁（2027-01-01）：首頁的圓環走到 100，從圓環中間打開水面，和直接打開首頁、打開內頁一樣。外面是蓋著的那張圖，裡面是已經在動的首頁。
     o = { el 圓環那一層, dial 圓環, enter(開口半徑) }；水還沒準備好就回 false，照舊化開 */
  const BACK = ON && came?.u && !less.matches ? $("turn-still") : null, LAST = BACK?.src ? { own: true, src: BACK.src } : null; if (LAST) { art = LAST; setTimeout(warm); }
  async function spread({ el, dial, enter: show }) {
    if (!LAST || told || busy) return false; if (warming) await Promise.race([warming, sleep(600)]); if (told || busy || state || art !== LAST || !ready()) return false; clearTimeout(late);
    await (told = (async () => {
      await calm(); leg = go2(from2(came.z)); since = came.z && came.c ? performance.now() - (Date.now() - came.c) : 0; dark = 0; size(); const q = dial.getBoundingClientRect(), R = dial.offsetWidth * .47; at = [(q.x + q.width / 2) / box.width, (q.y + q.height / 2) / box.height]; let k = 1;
      open(0, 1); host.style.zIndex = 2147483644; host.style.visibility = "visible"; await next(); await next(); BACK.remove(); el.classList.add("is-open");
      await play(T.load, t => { if (busy) return; open(t, 1); const r = rim * box.height, o = 1 - Math.min(1, Math.max(0, (r - R * .55) / (R * 1.1))); if (o !== k) { k = o; dial.style.transform = `scale(${Math.max(1, (r + 14) / R).toFixed(3)})`; dial.style.opacity = o.toFixed(3); } show(r); });
      host.style.zIndex = ""; if (!busy) { host.style.visibility = ""; since = 0; } setTimeout(cool, 1500);
    })()); return true;
  }
  if (came && !HOME) late = setTimeout(arrived, T.giveUp);
  addEventListener("pageshow", e => { if (!e.persisted) return; clearTimeout(stuck); came = take() || came; if (state === "covered") uncover(); else if (state === "left") again(); });
  addEventListener("pagehide", e => { /* the browser's own buttons: hand the water over as well, and put it up here, so it opens again on the way back */
    clearTimeout(stuck); if (busy && state === "covered" && art?.own) { const i = $("turn-still"); if (i) { i.getAnimations().forEach(a => a.cancel()); i.src = SEA.src; i.style.opacity = ""; } since = 0; if (gl) host.style.visibility = ""; } if (!ON || busy || art?.own) return; const s = still || came?.s; if (s) hand(s, 1); if (!e.persisted || !still || page()?.water) return;
    const r = doc.querySelector("#news-earth.is-copy a[href]")?.getBoundingClientRect(); at = r ? [(r.x + r.width / 2) / innerWidth, (r.y + r.height / 2) / innerHeight] : [.5, .5]; words(true); layer(); state = "covered";
  });

  /* back to the homepage, the browser keeps the last picture until the homepage has drawn its own (otherwise an old frame of it can show for a moment).
     @view-transition is used for that, its own effect is skipped (by the homepage's <head>, and here for every other way). Only the browser's own Back and Forward
     keep its short fade: there the page we leave has no time for its own way out */
  if (ON) addEventListener("pageswap", e => { const v = e.viewTransition; if (!v) return; v.ready.catch(() => { }); if (busy && !/\/(index[^/]*\.html)?$/.test(path(e.activation?.entry?.url || HERE))) v.skipTransition(); });

  /* ---------- which links; what is fetched ahead ---------- */
  const mine = a => { /* a plain link to another page of this folder */
    if (!a || a.hasAttribute("download") || a.target && a.target !== "_self") return null; let u; try { u = new URL(a.href); } catch { return null; }
    return u.origin === loc.origin && /\.html$/.test(u.pathname) && u.pathname.replace(/[^/]*$/, "") === DIR && u.pathname !== loc.pathname ? u : null;
  };
  const get = f => fetch(f, { priority: "low" }), early = a => { if (navigator.connection?.saveData) return; const all = k => Promise.all((a[k]?.splice(0) || []).map(f => get(f).then(r => r.blob()).catch(() => { }))); all("more").then(() => all("deep")); }, asked = new Set, near = u => {
    if (!u || busy) return; if (SH?.can) artOf(u).then(a => a.own && load(a).catch(() => { }).then(() => early(a))); else if (!page()?.water) warm(u).then(() => art?.own && early(art)); if (asked.has(u.pathname) || before(u.href)) return; asked.add(u.pathname);
    get(u.href).then(r => r.text()).then(t => { /* 停在最新消息時先抓好下一頁，和它的焦點圖片（照那一頁寫的抓，後台換圖也對）*/
      for (const m of [...(t.match(/id="focus"[\s\S]*?<\/ul>/)?.[0] || "").matchAll(/<img[^>]*?\ssrc="([^"]+)"/g)].slice(0, 5)) get(new URL(m[1], u.href)).then(r => r.blob()).catch(() => { });
    }).catch(() => { });
  };
  if (ON) {
    const css = doc.createElement("style"); css.textContent = `@view-transition{navigation:auto}::view-transition-old(root),::view-transition-new(root){animation-duration:.32s}#page-turn,#turn-still{position:fixed;left:0;top:0;width:100vw;height:100vh;height:100lvh;max-width:none;margin:0;object-fit:cover;z-index:2147483646}#turn-still{background:#0b2033}#page-turn{z-index:2147483647;visibility:hidden;touch-action:none}
#news-earth#news-earth.is-turn.is-past .ne-l>span{transform:translate3d(0,-115%,0);opacity:0;transition:transform .3s cubic-bezier(.5,0,.75,.4) calc(var(--i)*16ms),opacity .22s linear calc(var(--i)*16ms + 70ms)}
#news-earth#news-earth.is-turn.is-past .ne-cta .ne-l>span{transform:translate3d(0,-26px,0)}`; doc.head.append(css);
    if (HOME) guard(true);
    for (const k of ["pointerover", "focusin", "touchstart"]) doc.addEventListener(k, e => { const u = mine(e.target.closest?.("a[href]")); near(u); if (u) ahead2(u); }, { passive: true });
    doc.addEventListener("pointerdown", e => { const u = !e.button && mine(e.target.closest?.("a[href]")); if (u) ahead2(u, true); }, { capture: true, passive: true });
    doc.addEventListener("click", e => {
      const a = e.target.closest?.("a[href]"), u = mine(a); if (!u || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.defaultPrevented) return;
      e.preventDefault(); e.stopPropagation(); const r = a.getBoundingClientRect(); go(u.href, { x: r.x + r.width / 2, y: r.y + r.height / 2, back: true });
    }, true);
    if (HOME) { /* the news words are standing still: get everything ready now, never earlier */
      let iv = 0, n = 0; const look = () => { const s = W.__NEWS_EARTH__?.state; n = s?.active && s.P === 2 && !s.locked ? n + 1 : 0; if (n > 2 && !busy) { clearInterval(iv); near(mine(doc.querySelector("#news-earth a[href]"))); } };
      new MutationObserver(() => { clearInterval(iv); n = 0; if (html.hasAttribute("data-news-earth")) iv = setInterval(look, 250); else cool(); }).observe(html, { attributeFilter: ["data-news-earth"] });
    }
  }
  W.__TURN__ = { on: ON, soon: a => { const u = ON && mine(a); if (u) artOf(u); }, /* 按鈕出現的時候先抓好下一頁的第一張圖（只有檔案，不碰顯示卡）*/ get arriving() { return !!came; }, get from() { return came?.from || ""; }, ready: arrived, spread, go, warm, tune: T, get state() { return { state, busy, ready: ready(), still: still.length }; } };
})();
