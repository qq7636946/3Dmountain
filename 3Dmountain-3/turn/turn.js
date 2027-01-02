/* 無縫換頁（2027-01-02），配 turn/load.js：滑到連結、按下去的時候先抓下一頁的 3D 檔案（下一頁寫在 <meta name="turn-files">，手機 turn-files-m）；
   <html data-turn-seamless> 的頁面進場不再打開第二次水面，圖直接化成 3D，介面由 parts() 一個一個放出來。說明在 docs/無縫換頁-0102 */
/* 內頁的進場、退場（2027-01-01）：關於我們、投資項目、最新消息、文章頁共用這一支，和首頁同一種水面圓形打開。
   退場：字先往上收 → 從按下的地方張開一圈水面，水裡就是下一頁的第一張圖，慢慢推近 → 一蓋住，這一頁的 3D 就停 → 換網址。
   進場：下一頁的第一格就是同一張圖，上面轉載入圓環（turn/load.js）；3D 全部在圖的後面準備好，才從圓環打開水面，字跟著進來，馬上可以滑。
   上一頁、下一頁：海面從剛才按的地方打開，停在離開時的位置。?turn=0 ＝ 一般連結；系統設定「減少動態」時只有淡入淡出。
   每一頁要寫的：
     1. <html data-page-turn data-turn-pic="第一張圖" data-turn-pic-m="手機的第一張圖">；指定段落的（?part=contact）寫 data-turn-pic-contact、data-turn-pic-contact-m
     2. <head> 放接圖的那一小段，再放 <script defer src="turn/turn.js">
     3. 自己的 3D 畫好時：__TURN__.ready()（或 dispatchEvent(new Event("fi-live"))）。一直沒有叫，T.giveUp 之後圖自己化開
     4. 可以不寫：__TURN_PAGE__ = { leave() 自己的字收起, enter() 圖要化開了, back() 從上一頁回來 } */
(() => {
  "use strict";
  const W = window, doc = document, html = doc.documentElement, loc = location;
  if (W.__TURN__) return;
  /* 可以調的數字（毫秒）：out 蓋滿、back 打開、still 圖化開、calm 最多等 3D 順下來多久；words＝打開到幾成字回來；hold＝水面張到幾成，底下的 3D 先停 */
  const T = { wait: 80, out: 1120, back: 1100, words: .55, hold: .3, still: 700, calm: 1500, giveUp: 9000, load: 1050, melt: 520, stuck: 6000, most: 3600 },
    PUSH = { from: 1.105, rest: 1.046, ms: 1000, ease: [.25, .46, .45, .94], drift: .016, ms3: 3000, ms2: 3600, ease2: [.35, .12, .4, 1], out: 1.1 }, /* 按下去從 from 推到 rest（ms、ease），下一頁 rest → 剛好（ms2、ease2）；drift、ms3＝網路慢、還沒換過去時慢慢漂；out＝水邊離開畫面多遠就換網址。和首頁 index3/turn.js 同一組 */
    PIC = "turn/news.webp?v=1", PICM = "images/news/article-sea-tall.webp"; /* 回上一頁時兩頁都用的海面：橫的、直的（網站根目錄）*/
  const ON = !/[?&]turn=0(&|$)/.test(loc.search) && html.hasAttribute("data-page-turn"), KEY = "fi-turn",
    DIR = loc.pathname.replace(/[^/]*$/, ""), ROOT = DIR, HERE = (loc.pathname.slice(DIR.length) || "index.html") + loc.search, less = matchMedia("(prefers-reduced-motion: reduce)"),
    raf = W.requestAnimationFrame.bind(W), caf = W.cancelAnimationFrame.bind(W), next = () => new Promise(r => raf(r)), sleep = ms => new Promise(r => setTimeout(r, ms)),
    $ = id => doc.getElementById(id), warn = e => console.warn("turn:", e);
  let came = W.__TURN_IN__ || W.__FI_FROM__ || null, busy = false, state = "", stuck = 0; const SH = W.__FI_SHELL__, HOST = came?.host || null, come = HOST ? HOST.gate : Promise.resolve();      /* 在同一個視窗裡接的：HOST ＝ 上面那一頁給的紙條，come ＝ 水蓋滿了 */

  /* ---------- 水面和水邊：和首頁同一支。rev＝1：裡面是頁面、外面是水 ---------- */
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

  /* ---------- 蓋住畫面的那一層：一張小畫布，按下之前先準備好，用完把記憶體還回去 ---------- */
  let host, cv, gl = null, prog, U = null, tex = null, box, art = null, warming = null, at = [.5, .5];
  const SEA = { own: true, src: ROOT + (innerWidth < innerHeight * .8 ? PICM : PIC) }, ready = () => !!(gl && U && tex && tex.of === art) && !gl.isContextLost(), idle = () => busy || new Promise(r => W.requestIdleCallback ? requestIdleCallback(r, { timeout: 400 }) : setTimeout(r, 60));
  function makeGL() {
    cv = doc.createElement("canvas"); cv.width = cv.height = 1; cv.style.cssText = "display:block;width:100%;height:100%";
    gl = cv.getContext("webgl2", { antialias: false, depth: false, powerPreference: "high-performance" }); if (!gl) throw "no WebGL2";
    host = doc.createElement("div"); host.id = "page-turn"; host.setAttribute("aria-hidden", "true"); host.attachShadow({ mode: "open" }).append(cv); doc.body.append(host);
    cv.addEventListener("webglcontextlost", () => { host.remove(); gl = U = tex = null; });
    prog = gl.createProgram(); [VS, FS].forEach((s, i) => { const x = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(prog, x); }); gl.linkProgram(prog);
  }
  const linked = async () => {
    const x = gl.getExtension("KHR_parallel_shader_compile"); while (x && !gl.getProgramParameter(prog, x.COMPLETION_STATUS_KHR)) await sleep(20);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw gl.getProgramInfoLog(prog) + gl.getAttachedShaders(prog).map(s => gl.getShaderInfoLog(s));
    gl.useProgram(prog); const u = {}; for (const k of ["aspect", "ap", "o", "clock", "rev", "born", "hole", "art", "zm"]) u[k] = gl.getUniformLocation(prog, k); U = u;
  };
  async function picture() {
    const im = await createImageBitmap(await art.blob, { premultiplyAlpha: "none", colorSpaceConversion: "none" }), D = gl.TEXTURE_2D, t = gl.createTexture();
    gl.bindTexture(D, t); gl.texImage2D(D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.texParameteri(D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.generateMipmap(D); art.k = im.width / im.height; im.close(); if (tex) gl.deleteTexture(tex); tex = t; tex.of = art;
  }
  function size() { /* 每個 CSS 點最多 1.25 個像素，總共不超過 220 萬 */
    box = host.getBoundingClientRect(); const k = Math.min(W.devicePixelRatio || 1, 1.25, Math.sqrt(2.2e6 / (box.width * box.height))), w = Math.round(box.width * k), h = Math.round(box.height * k);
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
    const a = box.width / box.height, u = { aspect: [a], o: [o], rev: [rev], ap: [ap], born: [born], clock: [20 + performance.now() / 1e3 % 600], hole: [(at[0] - .5) * a, .5 - at[1]], art: [+art.own, art.own ? art.k : 16 / 9, art.own ? 0 : 1], zm: [zoom()] };
    gl.viewport(0, 0, cv.width, cv.height); for (const k in u) gl[`uniform${u[k].length}f`](U[k], ...u[k]); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  /* t 0…1：慢慢起、中間快、輕輕落。開口停在最遠的角落外面，那時候水邊的波紋已經收完了 */
  function open(t, rev) {
    const a = box.width / box.height, far = Math.hypot((Math.abs(at[0] - .5) + .5) * a, Math.abs(at[1] - .5) + .5), k = t - .1035 * Math.sin(2 * Math.PI * t), r = -.03 + (far * 1.07 + .19) * k;
    paint(t >= 1 ? 1 : Math.min(k, .9999), rev, r, Math.min(1, t * 10)); rim = r; return r / far;
  }

  /* ---------- 下一頁的第一張圖：那一頁自己寫在 <html> 上 ---------- */
  const load = a => a.blob ||= fetch(a.src).then(r => { if (!r.ok) throw r.status + " " + a.src; return r.blob(); }).catch(e => { a.blob = null; throw e; });
  const arts = new Map(), part = u => u.searchParams.get("part") || "", artKey = u => u.pathname + "#" + part(u);
  const artOf = u => { const k = artKey(u); let a = arts.get(k); if (!a) arts.set(k, a = fetch(u.pathname, { priority: "low" }).then(r => r.text()).then(t => {
    const h = t.match(/<html[^>]*>/)?.[0] || "", g = n => h.match(new RegExp(`\\b${n}="([^"]+)"`))?.[1], n = "data-turn-pic" + (part(u) ? "-" + part(u) : g("data-turn-pic-bare") ? "-bare" : "")      /* -bare：只有背景的那一張，東西到了新的一頁才依序進來 */, p = innerWidth < innerHeight * .8 && g(n + "-m") || g(n), deep = (t.match(new RegExp(`<meta name="turn-files${Math.min(innerWidth, innerHeight) < 600 ? "-m" : ""}" content="([^"]*)"`))?.[1] || "").split(" ").filter(Boolean).map(f => new URL(f, u.href).href); if (!p) return SEA;
    const x = ext(h, { own: true, page: u.href, src: new URL(p, u.href).href, deep, more: [...t.matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)="([^":]+\.(?:js|css)[^"]*)"/g)].map(m => new URL(m[1], u.href).href) }); load(x).catch(warn); return x;
  }).catch(e => { arts.delete(k); warn(e); return SEA; })); return a; };
  const shader = async () => { if (!gl) { await idle(); makeGL(); } if (!U) await linked(); };
  const warm = (u, a) => warming ||= (async () => { art = a || (u ? await artOf(u) : art || SEA); if (!ready()) { const got = load(art); await shader(); await got; await idle(); await picture(); await idle(); } size(); paint(1, 0); })().catch(warn).finally(() => { warming = null; });
  const cool = () => { if (busy || state || warming || !gl) return; if (tex) gl.deleteTexture(tex); tex = null; cv.width = cv.height = 1; };

  /* ---------- 底下那一頁：蓋住以後 3D 就停，換頁的那一刻電腦只忙下一頁 ---------- */
  let held = null, last = 0, muted = false; const kept = new Map();
  function hold(v) {
    if (v === !!held) return;
    if (v) { held = W.requestAnimationFrame; W.requestAnimationFrame = f => { kept.set(--last, f); return last; }; W.cancelAnimationFrame = i => { kept.delete(i) || caf(i); }; }
    else { W.requestAnimationFrame = held; held = null; raf(t => { for (const [i, f] of kept) { kept.delete(i); try { f(t); } catch (e) { warn(e); } } }); }
  }
  const page = () => W.__TURN_PAGE__, tell = s => { s ? html.setAttribute("data-change", s) : html.removeAttribute("data-change"); W.dispatchEvent(new CustomEvent("fi-change", { detail: { state: s || "home" } })); };
  /* 退場：這一頁自己的字先往上收（頁面有寫 leave 就用它的，其他的照下面那一段 CSS） */
  const words = out => { html.classList.toggle("turn-out", out); if (out) try { page()?.leave?.({}); } catch (e) { warn(e); } };
  const sound = off => { const b = doc.querySelector(".fi-sound"), on = b?.getAttribute("aria-pressed") === "true"; if (off ? on : muted && !on) b.click(); muted = off && on; };
  const shut = () => { if (doc.querySelector('[aria-controls="cm-menu"][aria-expanded="true"]')) doc.querySelector('[aria-controls="cm-menu"][aria-expanded="true"]').click(); };   /* 從選單點的：蓋住以後把選單關好，回來時才不會還開著 */
  const stop = e => { if (!busy || !e.isTrusted) return; e.stopImmediatePropagation(); if (e.cancelable && e.type !== "keydown") e.preventDefault(); };
  const lock = v => { if (v === busy) return; busy = v; for (const k of ["wheel", "touchstart", "touchmove", "touchend", "pointerdown", "mousedown", "keydown", "click"]) W[v ? "addEventListener" : "removeEventListener"](k, stop, { capture: true, passive: false }); };
  const play = (ms, fn) => new Promise(done => { /* 有一格慢了就停一下再走，不會跳過去 */
    let t = 0, was = 0, over = false; let late; const end = () => { if (!over) { over = true; clearTimeout(late); fn(1); done(); } }; late = setTimeout(end, 500);      /* 半秒內一格都畫不出來（顯示卡正忙）：不等了，直接往下走 */
    raf(function step(now) { if (over) return; if (!was) { clearTimeout(late); late = setTimeout(end, ms * 2 + 1500); } if (was) t += Math.min(34, now - was) / ms; was = now; if (t >= 1) return end(); fn(t); raf(step); });
  });

  const stills = () => ["turn-still", "fi-still"].map($).filter(Boolean);
  const layer = src => { let i = $("turn-cover"); if (!i) { i = new Image; i.id = "turn-cover"; i.alt = ""; i.decoding = "sync"; doc.body.append(i); } i.getAnimations().forEach(a => a.cancel()); i.style.cssText = ""; i.src = src; return i; };
  const fade = async (i, a, b, ms) => { i.style.opacity = a; await next(); i.style.transition = `opacity ${ms}ms cubic-bezier(.4,0,.6,1)`; await next(); i.style.opacity = b; await sleep(ms + 30); };

  /* ---------- 退場 ---------- */
  async function cover(x, y, u, back, soon) {
    state = "covering"; since = 0; tell("going"); words(true); sound(true); const t0 = performance.now();
    const a = back ? SEA : await Promise.race([artOf(u), sleep(700)]) || SEA; if (art !== a || !ready()) { if (warming) await Promise.race([warming, sleep(600)]); art = a; if (!ready()) await Promise.race([warm(null, a), sleep(a.own ? 900 : 500)]); }
    if (less.matches || !ready()) { const i = layer(a.src); i.style.opacity = 0; await i.decode().catch(() => { }); await fade(i, 0, 1, 260); hold(true); }
    else {
      size(); at = [x / box.width, y / box.height]; early(a); await sleep(T.wait + t0 - performance.now()); open(0, 0); host.style.visibility = "visible"; let i = layer(a.src), seen = i.decode().catch(() => { }); i.style.opacity = 0;
      if (a !== SEA) { since = performance.now(); leg = out; i.animate(...KEYS[0]).startTime = since; }   /* 圖先在背後解好，還是透明的；水蓋滿才放出來 */
      await play(T.out, t => { const far = open(t, 0); if (far > T.hold) hold(true); if (far > PUSH.out && i.style.opacity) { i.style.opacity = ""; soon?.(seen); } });
      await seen; await next(); await next(); host.style.visibility = "";
    }
    state = "covered"; tell("covered"); hold(true); shut();
  }
  /* ---------- 瀏覽器把這一頁從記憶裡拿回來：同一片海面，從剛才按的地方打開 ---------- */
  async function uncover() {
    clearTimeout(stuck); state = "opening"; lock(true); const i = $("turn-cover"), soft = less.matches; for (const s of stills()) s.remove(); if (!soft) { art = SEA; if (!ready()) { await warming; await Promise.race([warm(null, SEA), sleep(700)]); } } const go = !soft && ready(); since = 0;
    if (go) { host.getAnimations().forEach(a => a.cancel()); size(); open(0, 1); host.style.visibility = "visible"; await next(); await next(); i?.remove(); } SH?.shown?.();
    tell(""); hold(false); await calm(700); try { page()?.back?.(); } catch (e) { warn(e); }
    if (go) await play(T.back, t => { if (open(t, 1) > T.words) words(false); }); else if (i) { words(false); await fade(i, 1, 0, soft ? 200 : 600); }
    words(false); sound(false); if (gl) host.style.visibility = ""; i?.remove(); state = ""; lock(false); setTimeout(cool, 1500);
  }

  /* ---------- 換網址 ---------- */
  const note = a => { try { for (const k of ["-p", "-x"]) sessionStorage.removeItem(KEY + k); sessionStorage.setItem(KEY, JSON.stringify({ t: Date.now(), from: HERE, c: since ? Date.now() : Date.now() - 1e5, dir: a === SEA ? "back" : "fwd", less: 1, ...a !== SEA && { u: a.src, move: a.move, fl: a.fl }, ...a !== SEA && since && { r: 1, z: KEYS2() } })); } catch (e) { warn(e); } };
  const take = () => { try { const k = JSON.parse(sessionStorage.getItem(KEY)); sessionStorage.removeItem(KEY); return k; } catch { return null; } };
  const plain = u => { const x = new URL(u, loc.href); return x.pathname.replace(/index\.html$/, "") + x.search; }, before = url => { const n = W.navigation, i = n?.currentEntry?.index; return i > 0 && plain(n.entries()[i - 1].url) === plain(url); };   /* 上一頁就是要去的那一頁：回去，它還停在剛才的地方 */
  async function go(to, { x = innerWidth / 2, y = innerHeight / 2 } = {}) {
    const url = new URL(to, loc.href), back = before(url.href) || !!SH?.isPrev(url.href); if (busy) return; if (!ON) { (HOST ? top.location : loc).href = url.href; return; }
    lock(true); if (!back && await same(url, x, y)) return; let left = false; const off = () => { if (left) return; left = true; note(art || SEA); stuck = setTimeout(uncover, T.stuck); back ? SH?.isPrev(url.href) ? SH.back() : history.back() : (HOST ? top.location : loc).href = url.href; };
    try { await Promise.race([cover(x, y, url, back, seen => seen.then(() => { state = "covered"; tell("covered"); off(); })), sleep(T.most)]); } catch (e) { warn(e); } off();      /* T.most：蓋住畫面不管卡在哪一步，最多等這麼久就換頁 */
  }

  /* ---------- 進場：第一張圖一直慢慢推近，字先進來；3D 在圖的後面準備，連續幾格都順了才把圖化開 ---------- */
  const calm = (most = T.calm) => new Promise(ok => { let n = 0, was = 0, over = false; const end = () => { if (!over) { over = true; clearTimeout(late); ok(); } }, late = setTimeout(end, most); raf(function f(t) { if (over) return; n = was && t - was < 34 ? n + 1 : 0; was = t; n >= 6 ? end() : raf(f); }); });
  /* 有載入圓環的頁面（turn/load.js，2027-01-01）：圓環走滿、連續幾格都順了，從圓環中間打開水面；外面是這一頁的第一張圖，裡面是已經在動的頁面 */
  const LOAD = W.__LOAD__, FIRST = LOAD?.img?.src ? { own: true, src: LOAD.img.src } : null; if (FIRST && ON && !less.matches && !LOAD.quiet) warm(null, FIRST);
  async function unveil() {
    await Promise.all([LOAD.full(), calm()]); let went = false; const enter = () => { if (went) return; went = true; LOAD.free(); try { page()?.enter?.({ from: came?.from || "" }); } catch (e) { warn(e); } };
    if (ON && !less.matches && warming) await Promise.race([warming, sleep(600)]); const L = LOAD.el, D = LOAD.dial;
    if (FIRST && ON && !less.matches && !busy && !state && ready() && art === FIRST) {
      leg = go2(from2(came?.z)); since = came?.z && came.c ? performance.now() - (Date.now() - came.c) : 0; at = [.5, .5]; size(); { const r = D.getBoundingClientRect(); at = [(r.x + r.width / 2) / box.width, (r.y + r.height / 2) / box.height]; } const R = D.offsetWidth * .47; let k = 1;
      open(0, 1); host.style.zIndex = 2147483644; host.style.visibility = "visible"; await next(); await next(); LOAD.img.remove(); L.classList.add("is-open");
      await play(T.load, t => { if (!went && t > .04) LOAD.free(); const far = open(t, 1), r = rim * box.height, o = 1 - Math.min(1, Math.max(0, (r - R * .55) / (R * 1.1))); if (o !== k) { k = o; D.style.transform = `scale(${Math.max(1, (r + 14) / R).toFixed(3)})`; D.style.opacity = o.toFixed(3); } if (far > .2) enter(); });
      enter(); host.style.visibility = ""; host.style.zIndex = ""; LOAD.gone(); since = 0; setTimeout(cool, 1500);
    } else { enter(); L.style.transition = "opacity .5s linear"; await next(); L.style.opacity = 0; await sleep(540); LOAD.gone(); }
    setTimeout(ahead, 2500);
  }
  /* 無縫：字在圖上先進場；3D 準備好、連續幾格都順了，圖就化開。圖和 3D 用同一條曲線推近，位置對得上 */
  let said = false; const say = () => { if (said) return; said = true; html.classList.add("is-said"); try { page()?.enter?.({ from: came?.from || "" }); } catch (e) { warn(e); } };
  async function melt() {
    await come; if (HOST) say(); await Promise.all([LOAD.full(), calm(HOST ? 120 : 220)]); say(); const i = LOAD.flow || LOAD.img; if (LOAD.flow) LOAD.img.remove(); html.classList.remove("is-quiet"); LOAD.el.classList.remove("is-late"); LOAD.free();
    await Promise.all([i?.isConnected && fade(i, .997, 0, T.melt), LOAD.glow && fade(LOAD.glow, 1, 0, T.melt)]); LOAD.glow?.remove(); LOAD.gone(); if (HOST || LOAD.flow) { W.__WATER__.layer.hide(); if (!SH?.can) setTimeout(() => W.__WATER__.end(), 1200); } else i?.remove(); setTimeout(() => html.classList.add("is-all"), 4000);      /* 頁面沒有自己依序放介面出來的話 */ setTimeout(ahead, 2500);
  }
  if (LOAD?.quiet && HOST) come.then(say); else if (LOAD?.quiet) { const go = () => setTimeout(say, 60); doc.readyState === "complete" ? go() : doc.addEventListener("DOMContentLoaded", go, { once: true }); }
  /* 第一次造訪時，瀏覽器第一次畫漸層字、毛玻璃要現場準備 0.1 秒：趁還看不見，先把標題和整套介面畫過一遍，再收起來等進場 */
  if (HOST && !less.matches) { const first = async () => { html.classList.add("is-all", "turn-dress", "turn-show"); for (let i = 0; i < 3; i++) await next(); html.classList.remove("is-all", "turn-show"); await next(); await next(); html.classList.remove("turn-dress"); HOST.dressed?.(); }; doc.readyState === "loading" ? doc.addEventListener("DOMContentLoaded", first, { once: true }) : first(); }
  /* 介面一次出來一個：at ＝ { 名字: 幾秒 }，輪到了就在 <html> 加 in-名字；第一次畫每一種都要幾十毫秒，分開就看不出來 */
  const parts = async (at, end = 2.5) => { const t0 = performance.now(); if (!less.matches) for (const k in at) { await sleep(t0 + at[k] * 1000 - performance.now()); await next(); html.classList.add("in-" + k); await next(); } await sleep(less.matches ? 0 : t0 + end * 1000 - performance.now()); html.classList.add("is-all"); };
  let told = null, late = 0;
  const arrived = ({ now = false } = {}) => { clearTimeout(late); if (LOAD) return told ||= (LOAD.quiet ? melt() : unveil()).catch(e => { warn(e); LOAD.gone(); }); return told ||= (async () => { const L = stills(); if (!now && L.length) await calm(); try { page()?.enter?.({ from: came?.from || "" }); } catch (e) { warn(e); } if (now) L.forEach(i => i.remove()); else await Promise.all(L.map(i => fade(i, 1, 0, T.still).then(() => i.remove()))); setTimeout(ahead, 2500); })(); };
  if (LOAD) { if (LOAD.asked) setTimeout(arrived); } else if (came) late = setTimeout(arrived, T.giveUp); else addEventListener("load", () => setTimeout(ahead, 4500), { once: true });
  addEventListener("fi-live", () => arrived()); if (W.__FI_LIVE__) arrived();
  addEventListener("pageshow", e => { if (!e.persisted) return; clearTimeout(stuck); take(); uncover(); });
  addEventListener("pagehide", e => { /* 換過去以後，這裡先換成海面蓋著：回來的第一格就是它 */
    clearTimeout(stuck); if (!ON || !e.persisted) return; layer(SEA.src); if (gl) { host.getAnimations().forEach(a => a.cancel()); host.style.visibility = ""; } since = 0; if (!busy) { const r = doc.activeElement?.getBoundingClientRect?.(); at = r?.width && r.width < innerWidth ? [(r.x + r.width / 2) / innerWidth, (r.y + r.height / 2) / innerHeight] : [.5, .5]; } state = "covered"; });
  if (ON) addEventListener("pageswap", e => { const v = e.viewTransition; if (!v) return; v.ready.catch(() => { }); v.finished.catch(() => { }); if (busy) v.skipTransition(); });
  if (ON) addEventListener("pagereveal", e => { const v = e.viewTransition; if (v && came) { v.ready.catch(() => { }); v.finished.catch(() => { }); v.skipTransition(); } });

  /* ---------- 哪些連結、先準備什麼 ---------- */
  /* ---------- 在同一個視窗裡接下一頁（turn/water.js）---------- */
  const ext = (n, a) => { a.soft = /\bdata-turn-seamless\b/.test(n); const tall = innerWidth < innerHeight * .8, q = k => n.match(new RegExp(`\\b${k}="([^"]+)"`))?.[1], mv = tall && q("data-turn-move-m") || q("data-turn-move"); if (mv) a.move = new URL(mv, a.page).href; a.fl = (q("data-turn-flow") || "").split(",").map(Number); a.title = (n.match(/<title>([^<]*)/)?.[1] || "").replace(/&amp;/g, "&"); a.get = () => load(a); return a; };
  const open1 = () => !!doc.querySelector('[aria-controls="cm-menu"][aria-expanded="true"]'); let dwell = 0;
  const ahead2 = (u, now) => { if (!SH?.can || busy || SH.isPrev(u.href)) return; clearTimeout(dwell); const f = () => artOf(u).then(a => { if (!a.soft || busy) return; W.__WATER__.layer.pic(a); load(a).catch(() => { }).then(() => { if (!busy) SH.prepare(a, HERE); }); }); now ? f() : dwell = setTimeout(() => open1() && f(), 140); };
  async function same(url, x, y) { /* 換得過去回 true */
    if (!SH?.can || SH.isPrev(url.href)) return false; clearTimeout(dwell); tell("going"); words(true); sound(true); const a = await Promise.race([artOf(url), sleep(1100)]); if (!a?.soft) return false; state = "covering"; since = 0; at = [x / innerWidth, y / innerHeight];
    return SH.go(a, { water: W.__WATER__.layer, x, y, from: HERE, loaded: load(a), ms: T.out, wait: T.wait, holdAt: T.hold, hold: () => hold(true), words: () => { }, done: () => { state = "covered"; tell("covered"); hold(true); shut(); } });
  }
  const mine = a => { /* 同一個資料夾裡的頁面 */
    if (!a || a.hasAttribute("download") || a.target && a.target !== "_self") return null; let u; try { u = new URL(a.href); } catch { return null; }
    return u.origin === loc.origin && /(\.html|\/)$/.test(u.pathname) && u.pathname.replace(/[^/]*$/, "") === DIR && plain(u) !== plain(loc.href) ? u : null;
  };
  const asked = new Set, soon = a => { const u = ON && mine(a); if (u && !before(u.href)) artOf(u); };
  /* 下一頁的程式、3D 檔案先抓進瀏覽器的暫存，過去以後直接用。省流量模式不抓 */
  const early = a => { if (navigator.connection?.saveData) return; const get = k => Promise.all((a[k]?.splice(0) || []).map(f => fetch(f, { priority: "low" }).then(r => r.blob()).catch(() => { }))); get("more").then(() => get("deep")); };
  const near = u => { if (!u || busy) return; const b = before(u.href); if (b || SH?.isPrev(u.href)) return void warm(null, SEA); if (SH?.can) return void artOf(u).then(a => a.own && load(a).catch(() => { }).then(() => early(a))); warm(u).then(() => art?.own && early(art));
    if (asked.has(u.href)) return; asked.add(u.href); if (HTMLScriptElement.supports?.("speculationrules")) { const s = doc.createElement("script"); s.type = "speculationrules"; s.textContent = JSON.stringify({ prefetch: [{ source: "list", urls: [u.href], eagerness: "immediate" }] }); doc.head.append(s); } };
  /* 這一頁忙完、閒下來以後：先把水邊的畫法準備好；打開選單的時候，把選單裡每一頁的第一張圖先抓好（只有檔案） */
  let ahead1 = 0; function ahead() { if (!ON || less.matches || ahead1++) return; (W.requestIdleCallback || (f => setTimeout(f, 300)))(() => { if (SH?.can) W.__WATER__.layer; shader().catch(warn); load(SEA).catch(warn); }, { timeout: 3000 }); }
  const menu = () => { for (const a of doc.querySelectorAll(".cm-menu a[href]")) soon(a); };
  if (ON) {
    const css = doc.createElement("style"); css.textContent = `@view-transition{navigation:auto}::view-transition-old(root),::view-transition-new(root){animation-duration:.32s}
#page-turn,#turn-cover{position:fixed;left:0;top:0;width:100vw;height:100vh;height:100lvh;max-width:none;margin:0;object-fit:cover;z-index:2147483646}#turn-cover{background:#0b2033}#page-turn{z-index:2147483647;visibility:hidden;touch-action:none}
.turn-dress *{animation:none!important;transition:none!important}.turn-show #top,.turn-show #top *,.turn-show main h1,.turn-show main h1 *{opacity:1!important;transform:none!important;visibility:visible!important;clip-path:none!important}
.turn-out .iv-say{opacity:0!important;transition:opacity .24s linear!important}
.turn-out .l>span{transform:translate3d(0,-108%,0)!important;opacity:0!important;transition:transform .36s cubic-bezier(.5,0,.75,.4) calc(var(--i,0)*16ms),opacity .24s linear calc(var(--i,0)*16ms + 50ms)!important}`; doc.head.append(css);
    for (const k of ["pointerover", "focusin", "touchstart"]) doc.addEventListener(k, e => { const t = e.target.closest?.("a[href]"); t ? (near(mine(t)), mine(t) && ahead2(mine(t))) : e.target.closest?.("[aria-controls='cm-menu']") && menu(); }, { passive: true });
    doc.addEventListener("pointerdown", e => { const u = !e.button && mine(e.target.closest?.("a[href]")); if (u) ahead2(u, true); }, { capture: true, passive: true });
    addEventListener("click", e => {
      const u = mine(e.target.closest?.("a[href]")); if (!u || busy || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.defaultPrevented) return;
      e.preventDefault(); e.stopImmediatePropagation(); const r = e.target.closest("a[href]").getBoundingClientRect(), k = e.detail && (e.clientX || e.clientY); go(u.href, { x: k ? e.clientX : r.x + r.width / 2, y: k ? e.clientY : r.y + r.height / 2 });
    }, true);
  }
  W.__TURN__ = { on: ON, get loading() { return !!LOAD?.up; }, soon, calm, get arriving() { return !!came; }, get from() { return came?.from || ""; }, ready: arrived, zoom: () => 1, go, warm, parts, gate: async rest => { if (!HOST) return; let open = false; come.then(() => { open = true; }); await 0; if (open) return; if (rest) hold(true); await come; if (rest) hold(false); }, tune: T, get state() { return { state, busy, ready: ready() }; } };
})();
