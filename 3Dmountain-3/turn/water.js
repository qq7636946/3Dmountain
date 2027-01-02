/* 換頁的水面（2027-01-02）。一個檔案兩種身分：
   放在頁面裡 ＝ __WATER__：開一張畫布、下指令；再加上「在同一個視窗裡接下一頁」（最下面那一段）。
   當成 Worker 執行 ＝ 畫水的人：水邊、下一頁的第一張圖都在另一條執行緒畫，頁面再忙（3D 開機、編著色器）水都不會停。
   第一張圖不是死的：配一張很小的流向圖（turn/move/），河往遠處流、浪往前推、雲慢慢飄、草輕輕晃。
   流向圖：R、G ＝ 每秒往哪裡流（128 ＝ 不動），B ＝ 128 以上閃多少、128 以下草晃多少。 */
(function (G) {
  "use strict";
  var VS = `#version 300 es
out vec2 v;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);v=p*.5+.5;gl_Position=vec4(p,0.,1.);}`, FS = `#version 300 es
precision highp float;in vec2 v;out vec4 C;uniform sampler2D sea,mv;uniform float aspect,ap,o,clock,rev,born,zm;uniform vec2 hole;uniform vec3 art;uniform vec4 fl;uniform float pd;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
float spark(vec2 q,float t,vec2 sc,float s){q=mat2(.819,.574,-.574,.819)*q;vec2 g=q*sc;g.x+=g.y*.3;vec2 i=floor(g);float h=hash(i+s);
vec2 d=(fract(g)-.5-(vec2(hash(i+s+3.1),hash(i+s+7.7))-.5)*.5)/vec2(.17,.19+.14*h);return exp(-dot(d,d))*pow(max(0.,sin(t*(1.7+2.6*h)+h*41.)),3.)*step(.42,h);}
float blob(vec2 q,float t,vec2 sc,float s){vec2 g=q*sc,i=floor(g);float h=hash(i+s);
vec2 d=(fract(g)-.5-(vec2(hash(i+s+2.3),hash(i+s+5.9))-.5)*.45)/vec2(.11,.15);return exp(-dot(d,d))*pow(max(0.,sin(t*(1.2+1.8*h)+h*23.)),3.)*step(.7,h);}
vec3 pic(vec2 u){float pa=art.y;vec2 p=u-.5;p*=aspect>pa?vec2(1.,pa/aspect):vec2(aspect/pa,1.);if(art.x<.5)p=p*.90+vec2(0.,.016);p/=zm;p+=.5;vec2 t=vec2(p.x,1.-p.y);if(fl.x<=0.)return texture(sea,t).rgb;
vec3 m=texture(mv,t).rgb-.50196;vec2 f=sign(m.rg)*max(abs(m.rg)-.006,0.)*2.*fl.y*fl.x,g=vec2(t.x*pa,t.y);float hi=clamp((m.b-.012)*2.06,0.,1.)*fl.x,gr=clamp((-m.b-.012)*2.06,0.,1.)*fl.x,sp=length(f);
if(hi+gr+sp<=0.)return texture(sea,t).rgb;
t.x+=gr*fl.w*(sin(clock*2.1+g.x*13.+g.y*6.)*.62+sin(clock*3.7-g.x*31.+g.y*17.)*.38)/pa;f.x/=pa;
float P=pd,a=fract(clock/P+vnoise(g*5.)*.9),w=abs(2.*a-1.);vec2 d=f*P;
vec3 c=mix(texture(sea,t-d*(a-.5)).rgb,texture(sea,t-d*(fract(a+.5)-.5)).rgb,w),l=textureLod(sea,t,4.).rgb;
c=l+(c-l)*mix(1.,1./sqrt(w*w+(1.-w)*(1.-w)),smoothstep(.0,.006,sp)*.85);
float n=vnoise(g*vec2(64.,92.)+vec2(clock*3.1,clock*-4.3))*.6+vnoise(g*vec2(131.,190.)+vec2(clock*-5.2,clock*3.7))*.4;
return max(c+(c-l)*hi*fl.z*(n-.5)*2.,0.);}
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

  /* ==================== 一、畫水的人（平常在 Worker 裡）==================== */
  function brain(post, raf) {
    var gl, cv, prog, U = null, pics = new Map(), known = new Map(), cur = null, run = null, on = false, was = 0, dim = { w: 1, h: 1, a: 1 }, T0 = Date.now() - performance.now(), K = ["sea", "mv", "aspect", "ap", "o", "clock", "rev", "born", "hole", "art", "zm", "fl", "pd"];
    var epoch = function () { return T0 + performance.now(); };
    function bez(e) { var a = e[0], b = e[1], c = e[2], d = e[3]; return function (t) { if (t <= 0 || t >= 1) return Math.min(1, Math.max(0, t)); var p = t, q, x; for (var i = 0; i < 8; i++) { q = 1 - p; x = 3 * q * q * p * a + 3 * q * p * p * c + p * p * p - t; p -= x / (3 * q * q * a + 6 * q * p * (c - a) + 3 * p * p * (1 - c)); } q = 1 - p; return 3 * q * q * p * b + 3 * q * p * p * d + p * p * p; }; }
    function make(c) {
      cv = c; gl = cv.getContext("webgl2", { antialias: false, depth: false, powerPreference: "high-performance" }); if (!gl) throw "no WebGL2";
      prog = gl.createProgram(); [VS, FS].forEach(function (s, i) { var x = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(prog, x); }); gl.linkProgram(prog);
    }
    function linked() {
      if (U) return; if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw gl.getProgramInfoLog(prog) + gl.getAttachedShaders(prog).map(function (s) { return gl.getShaderInfoLog(s); });
      gl.useProgram(prog); U = {}; K.forEach(function (k) { U[k] = gl.getUniformLocation(prog, k); }); gl.uniform1i(U.sea, 0); gl.uniform1i(U.mv, 1);
    }
    var bmp = function (src, b) { return (b ? Promise.resolve(b) : fetch(src).then(function (r) { if (!r.ok) throw r.status + " " + src; return r.blob(); })).then(function (b) { return createImageBitmap(b, { premultiplyAlpha: "none", colorSpaceConversion: "none" }); }); };
    function tex(im, mip, unit) { var D = gl.TEXTURE_2D, t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(D, t); gl.texImage2D(D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.texParameteri(D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (mip) gl.generateMipmap(D); im.close(); return t; }
    function free(p) { if (p && gl) { gl.deleteTexture(p.t); if (p.m) gl.deleteTexture(p.m); } }
    async function pic(m) {
      known.set(m.src, { src: m.src, move: m.move, own: m.own, fl: m.fl }); var tell = function () { post({ t: "pic", src: m.src, all: Array.from(pics.keys()) }); }; if (pics.has(m.src)) return tell();      /* all：現在手上真的有的圖，頁面那邊照這個記 */
      /* 圖一到就能用；流向圖晚到沒關係，到了再慢慢動起來 */
      var mv = m.move ? bmp(m.move).catch(function () { return null; }) : Promise.resolve(null), im = await bmp(m.src, m.blob); linked();
      var p = { src: m.src, own: m.own ? 1 : 0, k: im.width / im.height, fl: [0, 0, 0, 0], m: null, at: 0 }; p.t = tex(im, true, 0);
      pics.forEach(function (q, k) { if (q !== cur) { free(q); pics.delete(k); } }); pics.set(m.src, p); bind(run && cur || p); if (!run) { cur = p; draw(1, 0, 0, 0); }
      mv.then(function (f) { if (!f) return; if (pics.get(m.src) !== p || !gl || gl.isContextLost()) return f.close(); p.m = tex(f, false, 1); p.fl = m.fl || p.fl; p.at = epoch(); bind(cur || p); });
      await Promise.race([mv, new Promise(function (r) { setTimeout(r, 60); })]); tell();
    }
    function bind(p) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, p.t); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, p.m || p.t); }
    function zoom(t) { var z = run && run.push; if (!z) return 1; var q = (t - z.c) / z.ms; return z.from + (z.to - z.from) * (z.f || (z.f = bez(z.ease)))(q); }
    function draw(o, rev, ap, born) {
      var t = epoch(), r = run || {}, p = cur, ramp = r.ramp ? Math.min(1, Math.max(0, (t - r.t0) / r.ramp)) : 1, at = r.at || [.5, .5]; ramp = Math.min(ramp, p.at ? (t - p.at) / 420 : 0); ramp = ramp * ramp * (3 - 2 * ramp);
      gl.viewport(0, 0, dim.w, dim.h); gl.uniform1f(U.aspect, dim.a); gl.uniform1f(U.o, o); gl.uniform1f(U.rev, rev); gl.uniform1f(U.ap, ap); gl.uniform1f(U.born, born); gl.uniform1f(U.clock, 20 + t / 1e3 % 600); gl.uniform2f(U.hole, (at[0] - .5) * dim.a, .5 - at[1]);
      gl.uniform3f(U.art, p.own, p.own ? p.k : 16 / 9, p.own ? 0 : r.dark || 0); gl.uniform1f(U.zm, zoom(t)); gl.uniform4f(U.fl, p.fl[0] * ramp, p.fl[1], p.fl[2], p.fl[3]); gl.uniform1f(U.pd, p.fl[4] || 1.7); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    /* t 0…1：慢慢起、中間快、輕輕落。開口停在最遠的角落外面，那時候水邊的波紋已經收完了 */
    function frame(now) {
      if (!run || !cur || !gl || gl.isContextLost()) { on = false; return; } raf(frame); var r = run, dt = was ? Math.min(34, now - was) : 0; was = now;
      if (r.ms && r.q < 1) {
        r.q = Math.min(1, r.q + dt / r.ms); var t = r.q, a = dim.a, far = Math.hypot((Math.abs(r.at[0] - .5) + .5) * a, Math.abs(r.at[1] - .5) + .5), k = t - .1035 * Math.sin(2 * Math.PI * t), R = -.03 + (far * 1.07 + .19) * k;
        draw(t >= 1 ? 1 : Math.min(k, .9999), r.rev, R, Math.min(1, t * 10)); for (var n in r.marks) if (R / far >= r.marks[n] || t >= 1) { delete r.marks[n]; post({ t: "mark", id: r.id, name: n }); } if (t >= 1) post({ t: "mark", id: r.id, name: "end" });
      } else draw(1, r.rev, 0, 0);
      if (r.seen < 3 && ++r.seen === 3) post({ t: "mark", id: r.id, name: "seen" });      /* 已經有三格交到螢幕上 */
    }
    return async function (m) {
      try {
        if (m.t === "init") { make(m.canvas); cv.width = cv.height = 1; }
        else if (m.t === "size") { dim = m; if (cv.width !== m.w || cv.height !== m.h) { cv.width = m.w; cv.height = m.h; } if (cur && U && !run) draw(1, 0, 0, 0); }
        else if (m.t === "pic") await pic(m);
        else if (m.t === "run") { var p = pics.get(m.src); if (!p && known.has(m.src)) { await pic(known.get(m.src)); p = pics.get(m.src); } if (!p) throw "no picture " + m.src;      /* 選單上一連滑過好幾項，這張可能已經讓給後面的了：再拿一次（瀏覽器有存，很快） */ cur = p; bind(p); m.q = 0; m.seen = 0; m.t0 = epoch(); m.marks = m.marks || {}; run = m; if (!on) { on = true; was = 0; raf(frame); } }
        else if (m.t === "off") { run = null; }
        else if (m.t === "cool") { run = null; cur = null; pics.forEach(free); pics.clear(); cv.width = cv.height = 1; }
      } catch (e) { post({ t: "fail", why: String(e && e.message || e), of: m.t, src: m.src }); }
    };
  }
  if (typeof document === "undefined") { var me = brain(function (m) { G.postMessage(m); }, G.requestAnimationFrame.bind(G)); G.onmessage = function (e) { me(e.data); }; return; }

  /* ==================== 二、頁面這邊：一張畫布、一個畫水的人 ==================== */
  var W = window, doc = document, html = doc.documentElement, FILE = doc.currentScript && doc.currentScript.src, raf = W.requestAnimationFrame.bind(W), next = function () { return new Promise(function (r) { raf(r); }); }, sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); }, warn = function (e) { console.warn("water:", e); };
  var apart = typeof Worker === "function" && !!HTMLCanvasElement.prototype.transferControlToOffscreen && typeof OffscreenCanvas === "function" && !/[?&]water=main(&|$)/.test(location.search);
  function layer() {
    var host = doc.createElement("div"), cv = doc.createElement("canvas"), box, send, runs = 0, waits = new Map(), got = new Map(), marks = new Map(), dead = false;
    host.id = "page-water"; host.setAttribute("aria-hidden", "true"); host.style.cssText = "position:fixed;left:0;top:0;width:100vw;height:100vh;height:100lvh;pointer-events:none;visibility:hidden;z-index:1"; cv.style.cssText = "display:block;width:100%;height:100%"; cv.width = cv.height = 1; host.append(cv); html.append(host);
    function hear(m) {
      if (m.t === "pic") { got.clear(); m.all.forEach(function (k) { got.set(k, 1); }); (waits.get(m.src) || []).forEach(function (f) { f(true); }); waits.delete(m.src); }
      else if (m.t === "mark") { var k = m.id + m.name, f = marks.get(k); marks.set(k, 1); if (f && f !== 1) f.forEach(function (g) { g(); }); }
      else if (m.t === "fail") { warn(m.of + "：" + m.why); if (m.src) { (waits.get(m.src) || []).forEach(function (f) { f(false); }); waits.delete(m.src); } if (m.of === "init") dead = true; }
    }
    var w = null; if (apart) { w = new Worker(FILE); w.onmessage = function (e) { hear(e.data); }; w.onerror = function (e) { dead = true; warn(e.message); waits.forEach(function (l) { l.forEach(function (f) { f(false); }); }); }; send = function (m, x) { w.postMessage(m, x || []); }; var off = cv.transferControlToOffscreen(); send({ t: "init", canvas: off }, [off]); }
    else { var b = brain(hear, raf); send = function (m) { b(m); }; send({ t: "init", canvas: cv }); }
    var L = {
      host: host, canvas: cv, get dead() { return dead; }, get box() { return box; },
      size: function () { /* 每個 CSS 點最多 1.25 個像素，總共不超過 220 萬 */
        box = host.getBoundingClientRect(); var k = Math.min(W.devicePixelRatio || 1, 1.25, Math.sqrt(2.2e6 / (box.width * box.height))); send({ t: "size", w: Math.round(box.width * k), h: Math.round(box.height * k), a: box.width / box.height });
      },
      has: function (a) { return !dead && got.has(a.src); },
      pic: function (a) { if (dead) return Promise.resolve(false); if (got.has(a.src)) return Promise.resolve(true); return new Promise(function (r) { var l = waits.get(a.src); if (l) return void l.push(r); waits.set(a.src, [r]); got.clear(); var go = function (b) { send({ t: "pic", src: a.src, move: a.move, own: a.own, fl: a.fl, blob: b || null }); }; a.get ? a.get().then(go, go.bind(null, null)) : go(null); }); },
      /* run({ src, at, rev, ms, marks, push, ramp })：ms 有寫 ＝ 圓形打開；沒寫 ＝ 整片都是會動的圖。回傳 on(名字) → Promise */
      run: function (o) { var id = ++runs + ":"; send(Object.assign({ t: "run", id: id, at: [.5, .5], rev: 0 }, o)); return function (name) { return new Promise(function (r) { var k = id + name, f = marks.get(k); if (f === 1) return r(); f ? f.push(r) : marks.set(k, [r]); }); }; },
      show: function (z) { if (!host.isConnected) html.append(host); host.getAnimations().forEach(function (e) { e.cancel(); }); host.style.transition = host.style.opacity = ""; host.style.zIndex = z; host.style.visibility = "visible"; }, hide: function () { host.style.visibility = "hidden"; send({ t: "off" }); marks.clear(); },
      cool: function () { host.style.visibility = "hidden"; got.clear(); marks.clear(); send({ t: "cool" }); },
      end: function () { dead = true; if (one === L) one = null; if (w) w.terminate(); host.remove(); }
    };
    return L;
  }
  var one = null;
  W.__WATER__ = { get layer() { return one || (one = layer()); }, get on() { return !!one; }, end: function () { if (one) one.end(); }, apart: apart };

  /* ==================== 三、在同一個視窗裡接下一頁 ====================
     最上面那一頁管：下一頁開在一個看不見的框裡，在水的後面整頁準備好；水蓋滿的那一刻直接亮出來。不換網址，就沒有空白的那一格。
     上一頁留著（3D 停住），按上一頁馬上回去。手機、記憶體小、舊瀏覽器、省流量：照舊換網址。 */
  var PUSH = { from: 1.105, to: 1, ms: 4200, ease: [.2, .7, .3, 1] }, KEYS = [[[{ transform: "scale(" + PUSH.from + ")" }, { transform: "scale(1)" }], { duration: PUSH.ms, fill: "both", easing: "cubic-bezier(" + PUSH.ease + ")" }]];
  var later = function () { var d = {}; d.p = new Promise(function (r) { d.ok = r; }); return d; };
  function shell() {
    var cur = { f: null, win: W, url: location.href, title: doc.title }, prev = null, nxt = null, n = history.state && history.state.fi || 0, moving = false, seen = null, tidy = null, tidyAt = 0, CSS = "position:fixed;left:0;top:0;width:100vw;height:100vh;height:100lvh;border:0;margin:0;z-index:2147483647;background:transparent;";
    var can = apart && !!W.chrome && !/[?&](turn=0|same=0)(&|$)/.test(location.search) && !matchMedia("(prefers-reduced-motion: reduce)").matches && matchMedia("(hover: hover) and (pointer: fine)").matches && innerWidth > 760 && innerHeight > 480 && !(navigator.connection && navigator.connection.saveData) && !(navigator.deviceMemory < 4);
    var rest = function (r, on) { try { if (on) { r.anim = r.win.document.getAnimations().filter(function (a) { return a.playState === "running"; }); r.anim.forEach(function (a) { a.pause(); }); if (r.f) r.f.style.visibility = "hidden"; else r.win.document.body.inert = true; } else { if (!r.f) r.win.document.body.inert = false; if (r.f) r.f.style.visibility = ""; (r.anim || []).forEach(function (a) { a.play(); }); r.anim = null; } } catch (e) { warn(e); } };
    /* 跟瀏覽器換頁時一樣的訊號：「這一頁看不見了／又看得見了」。配樂、迴圈都聽這個，會自己停、自己接回去 */
    var hush = function (r, on) { try { var d = r.win.document; if (on) { Object.defineProperty(d, "hidden", { configurable: true, get: function () { return true; } }); Object.defineProperty(d, "visibilityState", { configurable: true, get: function () { return "hidden"; } }); } else { delete d.hidden; delete d.visibilityState; } d.dispatchEvent(new Event("visibilitychange", { bubbles: true })); } catch (e) { warn(e); } };
    var drop = function (r) { if (!r) return; if (r === nxt) nxt = null; r.f.remove(); };
    function prepare(a, from) { /* 先在看不見的框裡把下一頁開好。一次只準備一頁 */
      if (!can || moving) return null; if (nxt && nxt.url === a.page) return nxt; drop(nxt);
      var f = doc.createElement("iframe"), r = { f: f, url: a.page, art: a, painted: later(), gate: later(), born: performance.now() }; f.allow = "autoplay; fullscreen"; f.tabIndex = -1; f.setAttribute("aria-hidden", "true"); f.style.cssText = CSS + "opacity:.001;pointer-events:none"; f.title = a.title || ""; f.src = a.page;
      f.onload = function () { var ok = false; try { ok = !!f.contentWindow.__TURN_IN__; } catch (e) { } if (!ok) { S.can = can = false; r.bad = true; r.painted.ok(false); if (!moving) drop(r); } };
      r.note = { t: Date.now(), from: from || "", dir: "fwd", less: 1, r: 1, u: a.src, move: a.move, fl: a.fl, z: KEYS, c: 0, host: { painted: r.painted.ok, gate: r.gate.p, go: null } }; nxt = r; html.append(f); f.getBoundingClientRect(); return r;      /* 一放進去就先排好大小：不然下一頁可能在框還沒有大小的時候就開始跑，以為自己在手機上 */
    }
    /* 框裡的頁面不能用：量錯大小（變成手機版）、或 3D 沒開成（顯示卡正忙、沒分到，頁面自己退成靜態圖；三種頁面各有記號）。這種就照原本的方式換頁 */
    var sick = function (r) { try { var c = r.f.contentWindow, e = c.document.documentElement; return c.__FI_BORN__ < W.innerWidth - 40 || e.classList.contains("is-flat") || e.dataset.iv === "plain" || e.classList.contains("no-gl") || e.hasAttribute("data-go") && !!e.querySelector("body") && !e.classList.contains("js"); } catch (x) { return false; } };
    var S = {
      can: can, get state() { return { n: n, cur: cur.url, prev: prev && prev.url, next: nxt && nxt.url, moving: moving, born: nxt && nxt.born }; },
      note: function (win) { return nxt && nxt.f.contentWindow === win ? nxt.note : null; },
      prepare: prepare, drop: function () { if (!moving) drop(nxt); }, isPrev: function (u) { return !!prev && prev.url.split("#")[0] === String(u).split("#")[0]; },
      back: function () { history.back(); }, shown: function () { if (seen) { var f = seen; seen = null; f(); } },
      /* 換過去。h ＝ 現在這一頁給的：water 它的水、at 按的地方、hold() 它的 3D 停、words() 字收起、done() 換好了 */
      go: async function (a, h) {
        if (moving) return; if (tidy) tidy(); var t0 = Date.now(), L = h.water, r = null, make = function () { if (!r && moving) { moving = false; r = prepare(a, h.from); moving = true; } }; moving = true; h.words();
        if (nxt && sick(nxt)) nxt.bad = true; if (nxt && nxt.url === a.page) make(); else h.loaded.then(make, function () { });      /* 圖的檔案一到就開後面那一頁：先讓圖拿完，慢的網路才不會兩邊搶 */
        if (!L.has(a) || nxt && nxt.bad) { await Promise.race([L.pic(a), sleep(1300)]); if (!L.has(a) || nxt && nxt.bad) { moving = false; drop(nxt); return false; } }      /* 圖一直沒到（網路很慢）：照舊的方法換網址 */
        make(); if (!r || r.bad) { moving = false; drop(r); return false; } var k = r.note; L.size(); cur.title = doc.title; n++; history.pushState({ fi: n }, "", a.page); if (a.title) doc.title = a.title;      /* 網址和分頁標題在這裡就換：瀏覽器重畫分頁列會佔住顯示卡一下，不要擠在接手那一格 */
        var b = L.box, wait = h.wait - (Date.now() - t0); if (wait > 0) await sleep(wait);
        k.c = Date.now(); var push = Object.assign({ c: k.c }, PUSH), on = L.run({ src: a.src, at: [h.x / b.width, h.y / b.height], ms: h.ms, marks: { hold: h.holdAt, out: 1.1 }, push: push }); L.show(2147483646); if (k.host.go) k.host.go(push); else k.push = push;
        on("hold").then(h.hold); var open = await Promise.race([on("out").then(function () { return true; }), sleep(h.ms * 2 + 1500)]); h.hold(); if (!open || !await Promise.race([r.painted.p.then(function (v) { return v !== false; }), sleep(700)]) || sick(r)) { try { sessionStorage.setItem("fi-turn", JSON.stringify(Object.assign({}, k, { t: Date.now(), host: undefined }))); } catch (e) { } moving = false; /#/.test(location.href) ? location.reload() : location.replace(location.href); return true; }      /* 水一直沒打開（不管什麼原因，不能停在這裡）、蓋滿以後再等 0.7 秒還沒好（這一頁自己還在下載大檔，把後面那頁擠住；真的換網址會中斷這些下載）、或 3D 沒開成：網址已經換了，帶著同一張圖照原本的方式重新開一次 */
        /* 接手：兩邊這一格畫的是同一張、同一個時刻 */
        r.f.style.opacity = "1"; r.f.style.pointerEvents = ""; r.f.removeAttribute("aria-hidden"); r.f.removeAttribute("tabindex"); await next(); await next(); r.gate.ok(); nxt = null; try { r.win = r.f.contentWindow; r.win.focus(); var name = r.win.document.title; if (name && name !== doc.title) doc.title = name; } catch (e) { warn(e); }
        var old = cur, gone = prev; prev = old; cur = r; moving = false; setTimeout(function () { L.hide(); hush(old, true); }, 200);
        /* 進場演完再收拾上一頁：不畫、不算，留在記憶裡等「上一頁」。更早的那一頁放掉 */
        tidy = function () { tidy = null; clearTimeout(tidyAt); if (gone && gone.f) gone.f.remove(); h.done(); L.cool(); old.win.dispatchEvent(new PageTransitionEvent("pagehide", { persisted: true })); rest(old, true); }; tidyAt = setTimeout(function () { (W.requestIdleCallback || setTimeout)(function () { if (tidy) tidy(); }, { timeout: 1500 }); }, 3400); return true;
      }
    };
    addEventListener("popstate", function () {
      var m = history.state && history.state.fi || 0, back = m === n - 1 && prev && !moving; n = m; if (!back) return void location.reload(); if (tidy) tidy();
      /* 回上一頁：它在框的後面先把海面鋪好，框才淡掉；海面再從剛才按的地方打開 */
      var old = cur; cur = prev; prev = null; drop(nxt); rest(cur, false); hush(cur, false); var away = function () { old.f.style.pointerEvents = "none"; old.f.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: "ease-in-out", fill: "forwards" }).onfinish = function () { old.f.remove(); }; }, late = setTimeout(function () { S.shown(); }, 1500); seen = function () { clearTimeout(late); away(); };
      cur.win.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })); doc.title = cur.title || cur.win.document.title; try { cur.win.focus(); } catch (e) { }
    });
    return S;
  }
  var up = null; try { up = W.parent !== W && W.parent.__FI_SHELL__ || null; } catch (e) { }
  W.__FI_SHELL__ = up || shell(); W.__FI_BORN__ = W.innerWidth;
})(self);
