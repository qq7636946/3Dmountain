/* 選單的水底（2026-12-26）：打開選單，水面從按鈕那裡張開，整個畫面貼近河床的岩石。光從石頭裡透出來，跟著游標走；手劃過會起漣漪。
   畫在「水面開口」那張透明畫布上（end/water-edge.js 借的），不多開畫布；後面的河谷那時停著不畫。關起來就還回去，畫布縮成 1 點。
   img/stone.avif、grain.avif：Poly Haven rock_face_01（CC0）正面拍平和它的細顆粒，R G 法線、B 凹縫；img/net.webp：自己算的水光（bake/menu/） */
const VS = `#version 300 es
out vec2 v; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); v=p*.5+.5; gl_Position=vec4(p,0.,1.); }`;

/* 水面：真的波動方程，R 高度、G 速度。hit：x、y、半徑、力 */
const SIM = `#version 300 es
precision highp float; in vec2 v; out vec4 C; uniform sampler2D w; uniform vec2 px; uniform float asp; uniform vec4 hit[4];
void main(){ vec2 c=texture(w,v).rg; float s=texture(w,v+vec2(px.x,0.)).r+texture(w,v-vec2(px.x,0.)).r+texture(w,v+vec2(0.,px.y)).r+texture(w,v-vec2(0.,px.y)).r;
  float u=(c.g+(s*.25-c.r)*1.5)*.984, h=(c.r+u)*.996; for(int i=0;i<4;i++){ vec2 d=(v-hit[i].xy)*vec2(asp,1.); h+=hit[i].w*exp(-dot(d,d)/(hit[i].z*hit[i].z)); } C=vec4(h,u,0.,1.); }`;

const FS = `#version 300 es
precision highp float; in vec2 v; out vec4 C;
uniform sampler2D stone, wave, net, grain; uniform vec2 px, hole, cur, par; uniform vec3 pos; uniform vec4 look; /* look：放字的地方壓暗、直的螢幕、陽光的暖度、整體亮度 */
uniform float asp, t, ap, o, lit, zoom, fit;
#ifdef LOGO
uniform sampler2D mark; const vec3 near0=vec3(.225,.400,.545), far0=vec3(.085,.180,.270), wide=vec3(.38,.58,.70), core=vec3(.66,.66,.62); const float ax=-.16, aw=.160, calm=.07;
#else
const vec3 near0=vec3(.118,.238,.350), far0=vec3(.066,.146,.224), wide=vec3(.30,.48,.60), core=vec3(.54,.55,.53); const float ax=.08, aw=.120, calm=.62;
#endif
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y); }
/* 開口邊上的閃點：和 end/water-edge.js 同一套 */
float spark(vec2 q,float c,vec2 sc,float s){ q=mat2(.819,.574,-.574,.819)*q; vec2 g=q*sc; g.x+=g.y*.3; vec2 i=floor(g); float h=hash(i+s); vec2 d=(fract(g)-.5-(vec2(hash(i+s+3.1),hash(i+s+7.7))-.5)*.5)/vec2(.17,.19+.14*h); return exp(-dot(d,d))*pow(max(0.,sin(c*(1.7+2.6*h)+h*41.)),3.)*step(.42,h); }
float blob(vec2 q,float c,vec2 sc,float s){ vec2 g=q*sc,i=floor(g); float h=hash(i+s); vec2 d=(fract(g)-.5-(vec2(hash(i+s+2.3),hash(i+s+5.9))-.5)*.45)/vec2(.11,.15); return exp(-dot(d,d))*pow(max(0.,sin(c*(1.2+1.8*h)+h*23.)),3.)*step(.7,h); }
float spot(vec2 d,float r){ return exp(-dot(d,d)/r); }
/* 石頭後面的光：幾團慢慢飄的水光、一小點陽光，一團跟著游標 */
vec3 glow(vec2 q){ vec2 k=(q-pos.xy)*1.46/pos.z;
  vec3 L=mix(near0,far0,smoothstep(.22,1.12,length(k*vec2(.86,.80)-vec2(.04,0.))));
  vec2 a=k-vec2(ax+.05*sin(t*.13),-.47+.03*cos(t*.17)), b=k-vec2(.34+.04*cos(t*.12),.43+.04*sin(t*.15+1.)), e=k-vec2(-.50,.06+.05*sin(t*.10+2.));
  L+=wide*spot(a,aw)+core*spot(a*vec2(.80,1.25),.055)+vec3(.50,.36,.17)*look.z*spot((a-vec2(.02,-.01))*vec2(.8,1.2),.040);
  L+=vec3(.25,.45,.60)*spot(b,.105)+vec3(.42,.46,.46)*spot(b,.030)+vec3(.13,.24,.32)*spot(e,.080);
  L+=vec3(.24,.42,.53)*spot(q-cur,.055)*(1.-.5*look.x*smoothstep(asp*.10,-asp*.22,cur.x)); return L; }
void main(){
  vec2 p=(v-.5)*vec2(asp,1.), qc=p-hole; float r=length(qc), live=1.-smoothstep(.88,1.,o), fw=mix(.03,.06,o), side=1., Lt=0., band=0.; vec2 w2=vec2(0.);
  if(o<1.){ /* 還在張開：和網站其他的水面開口同一種邊 */
    float ang=atan(qc.y,qc.x+1e-6), n=.5*sin(ang*2.+t*.31)+.3*sin(ang*3.-t*.23+1.3)+.2*sin(ang*5.+t*.41+2.1), wr=sin(r*80.-t*2.6), d=(ap-r*(1.+.07*n)-.006*wr*live)/fw, born=min(1.,o*12.);
    if(d<-9.){ C=vec4(0.); return; }
    band=exp(-abs(d)/1.6)*live*born;
    if(d<9.){ float cr=vnoise(p*vec2(22.,14.)+vec2(t*.2,-t*.3))*.6+vnoise(p*vec2(55.,34.)-vec2(t*.45,t*.15))*.4, grit=vnoise(p*38.+vec2(0.,t*.5))*.65+vnoise(p*120.-vec2(t*.4,0.))*.35+(vnoise(p*260.)-.5)*.17;
      w2=vec2(vnoise(p*28.+vec2(t*.35,0.)),vnoise(p*28.+vec2(4.7,t*.3)))-.5; side=smoothstep(0.,1.,d+(grit-.5)*1.1+(cr-.5)*.5); float land=1.-side, edge=side*land*4., crest=smoothstep(.44,.72,cr+.22*max(0.,wr)*band), zone=band*(.25+.75*side)+edge*.9;
      Lt=(((spark(p,t,vec2(150.,50.),0.)+.75*spark(p,t*1.27,vec2(235.,78.),17.)+.6*blob(p,t*.9,vec2(70.,46.),29.))*crest*zone)*2.+smoothstep(.42,.82,cr)*band*.13+edge*smoothstep(.6,.85,cr)*.32+max(0.,wr)*band*land*.08)*born; } }
  /* 水面的斜度：手劃過的漣漪＋本來就有的小波＋開口那一圈 */
  vec2 g=vec2(texture(wave,v+vec2(px.x,0.)).r-texture(wave,v-vec2(px.x,0.)).r,texture(wave,v+vec2(0.,px.y)).r-texture(wave,v-vec2(0.,px.y)).r)*1.6;
  vec2 k1=vec2(7.,4.5),k2=vec2(-5.,8.),k3=vec2(12.,-9.); g+=(k1*cos(dot(k1,p)+t*.7)+k2*cos(dot(k2,p)-t*.6+1.)+k3*.6*cos(dot(k3,p)+t*1.1+2.))*.0017+w2*band*.30-qc/max(r,1e-4)*band*.22;
  /* 石面 */
  vec2 q=p/zoom+par+g*.10; vec3 s=texture(stone,.5+vec2(q.x/1.6,-q.y)/fit).rgb; vec2 N=s.rg*2.-1.+(texture(grain,q*vec2(3.1,-3.1)).rg*2.-1.)*.34; float cav=s.b;
  /* 光穿過石頭：表面的紋路把它打散，亮的地方才會像從石頭裡透出來；斜得太多的地方收一點 */
  vec2 k=p+N/(1.+length(N)*1.5)*.135*clamp(pos.z*.685,.46,1.)+g*.24; vec3 L=glow(k);
#ifdef LOGO
  vec2 m=(k-pos.xy)/pos.z; vec3 M=max(abs(m.x),abs(m.y))<.5?texture(mark,vec2(m.x+.5,.5-m.y)).rgb:vec3(0.); float ring=smoothstep(.40,.50,M.r), tip=smoothstep(.40,.50,M.g);
  L*=1.-.22*smoothstep(.08,.45,max(M.r,M.g)); L=mix(L,vec3(.026,.066,.108)+L*.08,ring*.95); L=mix(L,vec3(.014,.215,.405)+L*.16,tip*.94);
#endif
 
  /* 表面 */
  vec3 nn=normalize(vec3(N*1.05+g*2.2,1.)), lp=vec3(cur-p,.30); float ld=dot(lp,lp), at=1./(1.+ld*7.); vec3 l=lp/sqrt(ld), hv=normalize(l+vec3(0.,0.,1.)), h2=normalize(vec3(-.42,.60,1.68));
  float key=max(dot(nn,vec3(-.42,.60,.68)),0.), dif=max(dot(nn,l),0.)*at, sp=pow(max(dot(nn,hv),0.),38.)*at, s2=pow(max(dot(nn,h2),0.),26.);
  vec3 c=L*(.36+.95*key)*mix(.22,1.,cav); c+=vec3(.32,.55,.70)*(dif*.18+sp*.40)*cav+(vec3(.14,.25,.33)+L*.38)*s2*.30*cav;
  /* 水光：一張網，被另一張推著扭；哪裡亮、哪裡暗慢慢輪流 */
  vec2 w0=p*.52+N*.020+g*.40; float w1=texture(net,w0*.62+vec2(-t*.006,t*.008)+.37).g, w=texture(net,w0+(w1-.3)*.060+vec2(t*.009,t*.005)).r, lazy=vnoise(p*1.7+vec2(t*.05,-t*.04)), far=smoothstep(.24,.90,length((p-pos.xy)/vec2(1.,.80))*1.46/pos.z);
  w=max(w-.20,0.); w=w*w*(1.15+1.9*w1)*smoothstep(.22,.72,lazy); c+=vec3(.26,.54,.76)*w*(calm+(1.-calm)*far)*(.35+.75*key)*(.30+.70*cav);
  /* 左邊放字、右邊放小字：各壓一點 */
  c*=mix(1.,.70+.30*smoothstep(-asp*.50,asp*.12,p.x),look.x); c*=1.-.34*(1.-look.y)*smoothstep(asp*.26,asp*.42,p.x)*smoothstep(.42,.12,abs(p.y)); c*=1.-look.y*(.42*smoothstep(-.36,-.47,p.y)+.30*smoothstep(-.10,.16,p.y)); c*=1.-.26*smoothstep(.6,1.3,length(p/vec2(asp*.5,.5)*vec2(.8,.9)));
  c*=lit*look.w; c=c/(1.+max(max(c.r,max(c.g,c.b))-.80,0.)*.85);
  float a=clamp(side+(Lt+band*(1.-side)*.2)*(1.-side),0.,1.);
  C=vec4(min((c+(hash(gl_FragCoord.xy*.37)-.5)/255.)*side+vec3(.80,.90,1.)*Lt+vec3(.03,.13,.23)*band*(1.-side)*(1.-side)*.2,vec3(a)),a); }`;
const U1 = ["w", "px", "asp", "hit"], U2 = ["stone", "wave", "net", "grain", "mark", "px", "hole", "cur", "par", "pos", "look", "asp", "t", "ap", "o", "lit", "zoom", "fit"];

export function createDeep(edge, { phone = false, calm = async () => { }, later } = {}) {
  const LOGO = new URLSearchParams(location.search).has("logo");   /* 對照用：?logo 石頭裡有 LOGO（img/mark.webp：LOGO 的距離圖），平常不載 */
  const cv = edge.canvas; let gl = edge.gl; if (!gl) return null;
  const GH = phone ? 112 : 128, near = (dt, r) => 1 - Math.exp(-dt * r), wait = ms => new Promise(r => setTimeout(r, ms));
  let A = null, B = null, T = {}, tex = [], fb = [], GW = 1, cur = 0, simOk = false, alive = false, raf = 0, last = 0, W = 1, H = 1, time = 20, acc = 0, touched = 0, drawnAt = 0;
  const S = { on: false, k: 0, to: 0, out: false, x: .9, y: .06, mx: .5, my: .5, cx: 0, cy: 0, px: 0, py: 0, hits: [], lit: 0, age: 0, done: null, after: null };
  const make = async (fs, names) => { const p = gl.createProgram(), sh = [VS, fs].map((s, i) => { const k = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER); gl.shaderSource(k, s); gl.compileShader(k); gl.attachShader(p, k); return k; }); gl.linkProgram(p); const e = gl.getExtension("KHR_parallel_shader_compile"); while (e && !gl.isContextLost() && !gl.getProgramParameter(p, e.COMPLETION_STATUS_KHR)) await wait(12);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error("著色器：" + sh.map(k => gl.getShaderInfoLog(k)).join("")); sh.forEach(k => gl.deleteShader(k)); return { p, u: Object.fromEntries(names.map(k => [k, gl.getUniformLocation(p, k)])) }; };
  const get = async name => { const r = await fetch(new URL("./img/" + name, import.meta.url), { priority: "low" }); if (!r.ok) throw Error(name + " " + r.status); return createImageBitmap(await r.blob(), { premultiplyAlpha: "none", colorSpaceConversion: "none" }); };
  const pic = async (name, wrap, other) => { const im = await get(name).catch(e => { if (other) return other(); throw e; }); await calm(); if (gl.isContextLost()) throw Error("畫面被系統收走");
    const t = gl.createTexture(), D = gl.TEXTURE_2D; gl.bindTexture(D, t); gl.texImage2D(D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(D); gl.texParameteri(D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(D, gl.TEXTURE_WRAP_T, wrap); im.close?.(); edge.mend(); return t; };
  /* 漣漪用的小水池 */
  function pool() {
    const w = Math.round(GH * Math.min(2.4, Math.max(.45, W / H))); if (w === GW && tex.length) return; GW = w; tex.forEach(x => gl.deleteTexture(x)); fb.forEach(x => gl.deleteFramebuffer(x)); const D = gl.TEXTURE_2D; simOk = !!(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float")); gl.activeTexture(gl.TEXTURE2);
    tex = [0, 1].map(() => { const x = gl.createTexture(); gl.bindTexture(D, x); gl.texStorage2D(D, 1, gl.RG16F, GW, GH); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(D, a, b); return x; });
    fb = tex.map(x => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, D, x, 0); if (simOk && gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) simOk = false; if (simOk) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } return f; }); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  function size() { W = edge.box.clientWidth || innerWidth; H = edge.box.clientHeight || innerHeight; const k = Math.min(devicePixelRatio || 1, phone ? 1.5 : 1.25, Math.sqrt((phone ? 1.1e6 : 2.2e6) / (W * H))), w = Math.max(2, Math.round(W * k)), h = Math.max(2, Math.round(H * k)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } pool(); }
  function sim() {
    gl.useProgram(A.p); gl.viewport(0, 0, GW, GH); gl.activeTexture(gl.TEXTURE2); gl.uniform1i(A.u.w, 2); gl.uniform2f(A.u.px, 1 / GW, 1 / GH); gl.uniform1f(A.u.asp, W / H); const b = new Float32Array(16); for (let i = 0; i < 4; i++) { const h = S.hits.shift(); if (h) b.set(h, i * 4); else b[i * 4 + 2] = 1; } gl.uniform4fv(A.u.hit, b);
    gl.bindTexture(gl.TEXTURE_2D, tex[cur]); gl.bindFramebuffer(gl.FRAMEBUFFER, fb[cur ^= 1]); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  /* 構圖：橫的螢幕亮的地方在右邊、左邊放字；直的螢幕亮的地方在下面、整片暗一點 */
  const plan = a => a < .8 ? { x: a * .13, y: -.20, s: Math.max(.60, a * 1.06), left: .45, warm: .35, bright: .74, foot: 1 } : { x: a * .125, y: .01, s: Math.min(1.46, a * .96), left: 1, warm: .6, bright: 1, foot: 0 };
  function paint() {
    const a = W / H, u = B.u, K = { ...plan(a), ...api.look }, far = Math.hypot((Math.abs(S.x - .5) + .5) * a, Math.abs(S.y - .5) + .5) * 1.12 + .2; gl.viewport(0, 0, cv.width, cv.height); gl.useProgram(B.p); [T.stone, T.grain, tex[cur], T.net, T.mark].forEach((x, i) => { if (!x) return; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); }); gl.uniform1i(u.stone, 0); gl.uniform1i(u.grain, 1); gl.uniform1i(u.wave, 2); gl.uniform1i(u.net, 3); if (LOGO) gl.uniform1i(u.mark, 4);
    gl.uniform2f(u.px, 1 / GW, 1 / GH); gl.uniform2f(u.hole, (S.x - .5) * a, .5 - S.y); gl.uniform2f(u.cur, (S.cx - .5) * a, .5 - S.cy); gl.uniform2f(u.par, S.px, S.py); gl.uniform1f(u.asp, a); gl.uniform1f(u.t, time); gl.uniform1f(u.ap, far * S.k); gl.uniform1f(u.o, S.k); gl.uniform1f(u.lit, S.lit); gl.uniform1f(u.zoom, 1 + .16 * (1 - S.age)); gl.uniform1f(u.fit, Math.max(a / 1.6, 1) * 1.1);
    gl.uniform3f(u.pos, K.x, K.y, K.s); gl.uniform4f(u.look, K.left, K.foot, K.warm, K.bright); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function tick(now) {
    raf = 0; if (!S.on || !alive) return; if (S.to === S.k && now - touched > 1500 && now - drawnAt < 30) { raf = requestAnimationFrame(tick); return; }   /* 手停著：一秒 30 格就夠 */
    const d = Math.min(.05, Math.max(.001, (now - drawnAt) / 1000)); drawnAt = now; time += d; S.age += (1 - S.age) * near(d, 2.2); S.lit += ((S.out ? .9 : 1) - S.lit) * near(d, 3.4);
    const c = near(d, 3.2), h = near(d, 2); S.cx += (S.mx - S.cx) * c; S.cy += (S.my - S.cy) * c; S.px += ((S.mx - .5) * .035 - S.px) * h; S.py += ((.5 - S.my) * .03 - S.py) * h;
    if (S.to !== S.k) { S.t = Math.min(1, S.t + Math.min(d, .034) / S.ms); const q = S.to ? 1 - (1 - S.t) ** 2.2 : S.t * S.t * (3 - 2 * S.t); S.k = S.t >= 1 ? S.to : S.from + (S.to - S.from) * q; }
    if (simOk) { acc = Math.min(acc + d, .05); while (acc > 1 / 120) { acc -= 1 / 120; sim(); } } paint();
    if (S.k === S.to && S.done) { const f = S.done, g = S.after; S.done = S.after = null; f(); g?.(); } if (S.on) raf = requestAnimationFrame(tick);
  }
  const go = (to, ms, done) => { const old = S.after; S.after = null; S.from = S.k; S.t = 0; S.ms = ms / 1000; S.to = to; S.done = done || null; touched = performance.now(); if (!raf) { drawnAt = touched; raf = requestAnimationFrame(tick); } old?.(); };
  const stop = () => { S.on = false; S.k = S.to = 0; cancelAnimationFrame(raf); raf = 0; edge.back(); const g = S.after; S.done = S.after = null; g?.(); };
  /* 著色器在載入畫面的時候就編好（那一下會卡一點點）；圖片等頁面開了、手停下來才一張一張拿；最後在看不到的地方先畫一次，第一次打開才不會頓 */
  async function build() {
    try {
      gl = edge.gl; if (!gl) return false; tex = []; fb = []; GW = 1; [A, B] = await Promise.all([make(SIM, U1), make(LOGO ? FS.replace("precision", "#define LOGO\nprecision") : FS, U2)]); await later; for (const [k, n, w, o] of [["stone", "stone.avif", gl.MIRRORED_REPEAT, () => get("stone.webp")], ["grain", "grain.avif", gl.REPEAT, () => new ImageData(new Uint8ClampedArray([128, 128, 128, 255]), 1, 1)], ["net", "net.webp", gl.REPEAT], ...(LOGO ? [["mark", "mark.webp", gl.CLAMP_TO_EDGE]] : [])]) T[k] = await pic(n, w, o);   /* 看不懂 AVIF 的瀏覽器：換 webp，沒有細顆粒 */
      await calm(); while (!edge.lend(() => { }, false)) await wait(300); size(); S.k = .5; if (simOk) sim(); paint(); S.k = 0; edge.back(); return alive = true;
    } catch (e) { console.warn("選單的水底：", e); return false; }
  }
  cv.addEventListener("webglcontextlost", () => { alive = false; if (S.on) { stop(); api.gone?.(); } }); cv.addEventListener("webglcontextrestored", () => setTimeout(build, 1500));
  const api = {
    S, ready: build(), look: null, get alive() { return alive; }, get full() { return S.on && S.k >= 1; },
    open(x, y, ms = 1150) { if (!alive) return false; if (!S.on) { if (!edge.lend(() => size())) return false; size(); S.on = true; S.k = 0; S.age = 0; S.lit = .35; S.cx = x / W; S.cy = y / H; S.hits.length = 0; } S.out = false; S.x = x / W; S.y = y / H; S.hits.push([S.x, 1 - S.y, .06, .5]); S.mx = W < H ? .62 : .72; S.my = W < H ? .60 : .42; go(1, ms); return true; },
    close(x, y, ms = 760, done) { if (!S.on || !alive) return done?.(); S.out = true; S.x = x / W; S.y = y / H; go(0, ms, stop); S.after = done; },
    move(x, y) { const X = x / W, Y = y / H, m = Math.hypot((X - S.mx) * W / H, Y - S.my); S.mx = X; S.my = Y; touched = performance.now(); if (m > .004 && S.hits.length < 8) S.hits.push([X, 1 - Y, .022, Math.min(.05, m * 1.1)]); },
    drop(x, y, f = .22) { S.hits.push([x / W, 1 - y / H, .035, f]); touched = performance.now(); },
    still(o) { edge.lend(() => { }); size(); Object.assign(S, { on: true, k: 1, to: 1, age: 1, lit: 1 }, o); if (o.time) time = o.time; for (let i = 0; i < (o.sim || 0); i++) sim(); paint(); }
  };
  return api;
}
