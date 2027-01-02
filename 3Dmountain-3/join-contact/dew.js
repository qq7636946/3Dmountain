/* 聯絡我們的水滴（2027-01-02 第四版）：一顆大的、很多顆小的，全部一次畫完。
   每一顆都知道旁邊有誰：靠近會拉出細頸、碰到就併成一顆；大水滴散開、送出時收回來，都是同一套。
   玻璃的算法和第三版的 drop-sky.js 一樣；水滴裡的倒像用縮小的畫面，水滴越小看得越模糊，細節不會閃。 */
import { mix, sat, w, unit, low } from "./kit.js?v=1";
const MAX = 56, TAU = 6.28319;
const VS = `#version 300 es
precision highp float;precision highp int;layout(location=0) in ivec4 a0;layout(location=1) in ivec4 a1;layout(location=2) in ivec2 a2;uniform vec4 B[${MAX}];uniform vec2 S;uniform float kn;out vec2 P;flat out int id,cnt;flat out ivec4 n0,n1;
void main(){id=a2.x;cnt=a2.y;n0=a0;n1=a1;vec4 b=B[id];P=b.xy+(vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.)*(b.z*1.05+(cnt>0?kn*2.4:0.)+2.);gl_Position=vec4(P.x/S.x*2.-1.,1.-P.y/S.y*2.,0.,1.);}`;
const FS = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;uniform vec4 B[${MAX}],E[${MAX}];uniform sampler2D Q,Z;uniform vec2 S,lum;uniform float T,kn,am;uniform vec3 sk,gd;in vec2 P;flat in int id,cnt;flat in ivec4 n0,n1;out vec4 C;
const vec2 LD=vec2(-.62,-.78);const vec3 WH=vec3(.82,.92,1.);
vec4 vz(vec2 p){vec2 i=floor(p),f=p-i;return textureLod(Z,(i+f*f*(3.-2.*f)+.5)*.00390625,0.);}
/* 一顆水滴的邊：表面張力讓它輕輕抖（二階、三階），抖多大看 E.y */
float sd(int i,out vec2 n){vec4 b=B[i],e=E[i];vec2 o=P-b.xy;float l=length(o);vec2 m=o/max(l,1e-3);float c2=m.x*m.x-m.y*m.y,s2=2.*m.x*m.y,c3=m.x*(m.x*m.x-3.*m.y*m.y),s3=m.y*(3.*m.x*m.x-m.y*m.y),f=e.w;
float h=(c2*sin(T*1.32*f+e.z)+s2*cos(T*1.18*f-e.z*.7))*.58+(c3*cos(T*1.84*f+e.z*1.4)-s3*sin(T*1.62*f+e.z))*.34,R=b.z*(1.+h*e.y);n=o/R;return l-R;}
vec3 glass(vec3 c,vec2 m,float k,float z,vec3 bh,float s,float R,float hov){
float lit=dot(m,LD),ga=smoothstep(.80,.995,k),ln=clamp(R*.0065,.62,3.2),gy=dot(c,vec3(.3,.59,.11));vec2 n=m*k;c=mix(c,gy*vec3(.79,1.01,1.22),smoothstep(-.10,.05,c.r-c.b*.93)*.72);
c*=1.-.15*k*k;c=mix(c,bh,ga*.90);vec3 rf=vec3(2.*z*n,2.*z*z-1.);float F=.02+.98*pow(1.-z,5.);c=mix(c,mix(gd*.8,sk*1.14+.025,smoothstep(-.55,.75,-rf.y)),min(.74,F*.96));
float a1=exp(-pow((s-ln*1.1)/(ln*.9),2.)),a2=exp(-pow((s-ln*4.2)/(ln*1.8),2.)),rim=exp(-pow((k-.925)/.016,2.));c*=1.-(.40*a2*(.55+.45*smoothstep(.3,-.9,lit))+.10*rim);
c+=WH*(a1*(.28+.64*smoothstep(-.35,1.,lit)+.36*smoothstep(.45,1.,-lit))*(.64+.14*hov)*mix(vec3(1.),sk*1.4+.35,.5));c+=(sk*.58+.11)*rim*(.12+.36*smoothstep(.0,1.,lit)+.16*smoothstep(.3,1.,-lit))*(1.+.25*hov);
float an=atan(m.x*LD.y-m.y*LD.x,lit),g0=smoothstep(.735,.872,k)*(1.-smoothstep(.884,.902,k)),cr=(1.-smoothstep(.28,.88,abs(an+.10)))*g0,e2=(1.-smoothstep(.0,.25,abs(an-1.02)))*g0;c+=vec3(.86,.95,1.)*(cr*cr*.36+cr*.38+e2*e2*.32)*(1.+.22*hov);
float ge=smoothstep(.08,1.,-lit),gt=ge*ge*exp(-pow((k-.855)/.088,2.));c+=vec3(.56,.83,.97)*gt*(.34+.20*hov+.18*vz(vec2((3.14159-abs(an))*7.,k*13.-T*.22)).r);
vec2 sp=(m*k-LD*.43)*R;float q=length(sp)/max(R*.030,.95);c+=vec3(.96,.99,1.)*(exp(-q*q*1.55)*.98+exp(-q*1.2)*.22);vec2 s2=(m*k+LD*.74)*R;float q2=length(s2)/max(R*.055,1.3);c+=vec3(.72,.91,1.)*exp(-q2*q2*1.4)*(.22+.18*hov);return c;}
void main(){
vec2 N;float d=sd(id,N),W=1.,R=B[id].z,al=B[id].w,hov=E[id].x;vec2 ctr=B[id].xy;bool mine=true;
for(int j=0;j<cnt;j++){int k=j<4?n0[j]:n1[j-4];vec2 q;float e=sd(k,q);if(e<d||e==d&&k<id)mine=false;float x=exp(min(d-e,0.)/kn);W+=x;N+=q*x;ctr+=B[k].xy*x;R+=B[k].z*x;al+=B[k].w*x;hov+=E[k].x*x;}
N/=W;ctr/=W;R/=W;al/=W;hov/=W;float s=d-kn*log(W),e1=clamp(1.+s/R,0.,.9988),nn=min(length(N),.9988),kk=mix(nn,e1,smoothstep(.55,1.,e1));vec2 m=N/max(length(N),1e-4);
vec2 n=m*kk;n+=(vz(n*2.1+vec2(T*.40,-T*.30)+E[id].z).gb-.5)*am*sqrt(1.-kk*kk);kk=min(length(n),.9988);m=n/max(kk,1e-4);float z=sqrt(1.-kk*kk);
vec2 e=vec2(ctr.x/S.x,1.-ctr.y/S.y),off=vec2(-m.x,m.y)*kk*(.5+.5*kk*kk)*vec2(S.x>S.y?.40:.62,.46),ex=dFdx(e+off),ey=dFdy(e+off);float dp=.013*kk*kk;vec2 a=1.-abs(1.-abs(e+off)),b=1.-abs(1.-abs(e+off*(1.-dp))),c=1.-abs(1.-abs(e+off*(1.+dp)));
vec3 g=textureGrad(Q,a,ex,ey).rgb,o=vec3(mix(g.r,textureGrad(Q,b,ex,ey).r,.78),g.g,mix(g.b,textureGrad(Q,c,ex,ey).b,.78));
o=mix(vec3(dot(o,vec3(.3,.59,.11))),o,.92)*(lum.x+.06*hov);o+=pow(max(o,0.),vec3(2.85))*(lum.y+.12*hov);vec2 pb=(P+m*R*(1.-e1)*3.6)/S;pb.y=1.-pb.y;
o=glass(o,m,kk,z,textureLod(Q,clamp(pb,0.,1.),0.).rgb,-s,R,hov);al*=clamp(.5-s,0.,1.);if(!mine||al<.004)discard;C=vec4(o*al,al);}`;

export function dew(gl, K, phone) {
  const P = K.begin(FS, VS), vao = gl.createVertexArray(), buf = gl.createBuffer(), I = new Int32Array(MAX * 10), B = new Float32Array(MAX * 4), E = new Float32Array(MAX * 4);
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, I.byteLength, gl.DYNAMIC_DRAW); [[0, 4, 0], [1, 4, 16], [2, 2, 32]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribIPointer(l, n, gl.INT, 40, o); gl.vertexAttribDivisor(l, 1); }); gl.bindVertexArray(null);
  const noise = gl.createTexture(), a = new Uint8Array(262144); let h = 7; for (let d = 0; d < a.length; d++) { h = (Math.imul(h ^ h >>> 15, 2246822519) + 1013904223) | 0; a[d] = (h ^ h >>> 13) >>> 8; }
  gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, noise); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, 256, 256); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 256, 256, gl.RGBA, gl.UNSIGNED_BYTE, a); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

  /* ---------- 每一顆：x y ＝ 畫面上的方向（畫面高度當 1、中間當 0），z ＝ 多遠。一直慢慢靠近，飛過鏡頭就從遠處再來一顆 ---------- */
  const N = phone ? 34 : 54, FREE = phone ? 9 : 15, FY = .43;      // 第 0 顆 ＝ 大水滴；1～FREE ＝ 一開始就在天上的；後面的從大水滴裡散出來
  let seed = 20270104, W = 1, H = 1, tall = phone, asp = 1.78, mWas = 0, gT = -1e9, gE = -1e9, gust = 0, hov = 0; const rnd = () => (seed = seed * 48271 % 2147483647) / 2147483647, L = [];
  /* 字在哪裡（0–1，由左上算起；中心、半徑）：水滴不會從那裡冒出來，飄過去也會慢慢繞開 */
  const ZONE = () => tall ? [[.5, .76, .42, .11], [.5, .5, .36, .24]] : [[.5, .80, .20, .15], [.5, .51, .225, .30]], hit = (X, Y, s) => { const z = ZONE()[s], x = (.5 + X / asp - z[0]) / z[2], y = (FY + Y - z[1]) / z[3]; return [Math.hypot(x, y), x * z[2] * asp, y * z[3]]; };
  const size = i => i % 9 === 4 ? mix(.022, .030, rnd()) : mix(.0048, .019, Math.pow(rnd(), 2.1));
  function put(b, far) { for (let n = 0; n < 8; n++) { roll(b, far); if (hit(b.x / b.z, b.y / b.z, mWas > .5 || b.i > FREE ? 1 : 0)[0] > 1.2) return; } }
  function roll(b, far) { b.z = far ? mix(1.9, 2.7, rnd()) : mix(.62, 2.5, Math.pow(rnd(), .8)); b.x = (rnd() - .5) * asp * 1.06 * b.z; b.y = mix(-.40, .54, rnd()) * b.z; b.r = size(b.i); b.a = far ? 0 : 1; b.ux = b.uy = 0; b.eat = null; b.wob = .006; }
  for (let i = 0; i < N; i++) { const b = { i, ph: rnd() * TAU, k: rnd(), sx: 0, sy: 0, sr: 0, al: 0 }; L.push(b); put(b, false); if (i > FREE) { b.z = mix(.62, 1.9, rnd()); const an = (i + .5 * rnd()) * 2.39996, q = Math.sqrt((i - FREE) / (N - FREE)); b.x = Math.cos(an) * q * asp * .52 * b.z; b.y = Math.sin(an) * q * .50 * b.z; const h = hit(b.x / b.z, b.y / b.z, 1), k = 1.25 / Math.max(h[0], .2); if (k > 1) { b.x += h[1] * (k - 1) * b.z; b.y += h[2] * (k - 1) * b.z; } } }
  const rank = L.map((b, i) => i <= FREE ? 0 : ((i * 7) % (N - FREE)) / (N - FREE));
  const ptr = { x: -1e4, y: -1e4, vx: 0, vy: 0, t: 0, on: false }, calm = matchMedia("(prefers-reduced-motion: reduce)");
  addEventListener("pointermove", e => { const t = performance.now(), d = Math.max(8, t - ptr.t); if (ptr.on && d < 120) { ptr.vx = mix(ptr.vx, (e.clientX - ptr.x) / d, .5); ptr.vy = mix(ptr.vy, (e.clientY - ptr.y) / d, .5); } ptr.x = e.clientX; ptr.y = e.clientY; ptr.t = t; ptr.on = e.pointerType === "mouse" || e.buttons > 0; }, { passive: true });
  document.addEventListener("pointerleave", () => { ptr.on = false; });
  const at = (x, y) => { let k = null, g = 1e9; for (const b of L) { if (b.al < .25 || b.sr < 3) continue; const d = Math.hypot(x - b.sx, y - b.sy) - b.sr * 1.25 - 5; if (d < 0 && d < g) { g = d; k = b; } } return k; };
  /* 戳一下：一顆散成六顆，四處彈開 */
  function burst(b) {
    const r = b.r, out = L.filter(q => q !== b && q.i && q.i <= (mWas > .9 ? N : FREE) && !q.eat).sort((p, q) => q.z + (1 - q.a) * 9 - p.z - (1 - p.a) * 9).slice(0, r * H / b.z < 9 ? 3 : 5); b.r = Math.max(.0045, r * .56); b.wob = .07;
    out.forEach((q, n) => { const an = b.ph + n / out.length * TAU + rnd() * .7, v = mix(.10, .20, rnd()) * b.z; q.x = b.x + Math.cos(an) * r * .4; q.y = b.y + Math.sin(an) * r * .4; q.z = b.z * mix(.98, 1.02, rnd()); q.r = Math.max(.004, r * mix(.30, .50, rnd())); q.a = 1; q.ux = Math.cos(an) * v; q.uy = Math.sin(an) * v; q.wob = .08; q.hush = performance.now() + 2600; }); b.hush = performance.now() + 2600;
  }
  addEventListener("click", e => { if (calm.matches || e.target.closest?.("a,button,input,textarea,select,label,form,.cm-menu,[role=option]") || document.documentElement.classList.contains("is-form")) return; const k = W / innerWidth, b = at(e.clientX * k, e.clientY * k); if (!b) return; if (b.i || mWas > .9) burst(b); else window.__PAGE__?.go(1); });
  /* 從畫面上一點往外推（打字、點欄位）：只有旁邊的會動 */
  const nudge = (x, y, v, far) => { for (const b of L) { const dx = b.sx - x, dy = b.sy - y, d = Math.hypot(dx, dy), f = 1 - d / (far * H); if (f <= 0) continue; const g = v * f * f * b.z / Math.max(d, 1); b.ux += dx * g; b.uy += dy * g; b.wob = Math.min(.07, b.wob + .03 * f); } };

  function step(m, dt, T) {
    const now = performance.now(), dm = m - mWas; mWas = m; const live = calm.matches ? 0 : 1, k = W / Math.max(1, innerWidth), px = ptr.x * k, py = ptr.y * k, sp = Math.hypot(ptr.vx, ptr.vy) * k * 1000 / H, near = .17 * H;
    if (now - ptr.t > 60) { ptr.vx *= Math.exp(-dt * 14); ptr.vy *= Math.exp(-dt * 14); } gust *= Math.exp(-dt * 1.5); const fade = Math.exp(-dt * 1.15), ql = (now - gT) / 1000;
    for (const b of L) {
      if (b.i > FREE && m < .02) { b.ux = b.uy = 0; continue; }
      b.z -= live * (.014 + .010 * b.k) * dt; if (b.i && b.i <= FREE) b.z -= dm * .55; b.ux *= fade; b.uy *= fade; b.wob = .005 + (b.wob - .005) * Math.exp(-dt * 1.7); b.a = Math.min(1, b.a + dt * (now - gE < 2500 ? 1.1 : .5));
      b.x += (live * (.0045 + .0085 * Math.sin(b.y * 2.1 + T * .13 + b.ph)) * b.z + b.ux + gust * (.6 + .8 * b.k) * b.z) * dt; b.y += (live * (-.0035 + .0065 * Math.cos(b.x * 1.8 + T * .11 + b.ph * 1.7)) * b.z + b.uy - Math.abs(gust) * .16 * b.z * (b.k - .3)) * dt;
      if (live && ptr.on && sp > .02 && b.sr > 1) {      // 手劃過去：一半被推開、一半被帶著走
        const dx = b.sx - px, dy = b.sy - py, d = Math.hypot(dx, dy), f = 1 - d / (near + b.sr); if (f > 0) { const g = f * f * Math.min(sp, 2.2) * dt * 2.6 * b.z, n = Math.max(d, 1), vl = Math.max(1e-4, Math.hypot(ptr.vx, ptr.vy)); b.ux += (dx / n * .62 + ptr.vx / vl * .50) * g; b.uy += (dy / n * .62 + ptr.vy / vl * .50) * g; b.wob = Math.min(.05, b.wob + f * Math.min(sp, 2) * dt * .10); }
      }
      if (m < .06 || m > .6) { const h = hit(b.x / b.z, b.y / b.z, m > .6 ? 1 : 0), f = 1.25 - h[0]; if (f > 0) { const g = f * .075 * b.z * dt / Math.max(.02, Math.hypot(h[1], h[2])); b.x += h[1] * g; b.y += h[2] * g; } }
      const X = b.x / b.z, Y = b.y / b.z; if (b.z < .40 || b.z > 3 || Math.abs(X) > asp * .5 + .08 + b.r / b.z || Y < -FY - .09 || Y > 1 - FY + .09) { if (b.i <= FREE || m > .98) put(b, true); }
      /* 碰到就併成一顆 */
      if (b.eat) { const q = b.eat, f = 1 - Math.exp(-dt * 5); b.x += (q.x / q.z * b.z - b.x) * f; b.y += (q.y / q.z * b.z - b.y) * f; b.r *= 1 - f; if (b.r < .0016) put(b, true); }
    }
    if (live && ql > 4) for (let i = 0; i < N; i++) { const b = L[i]; if (b.eat || b.al < .3 || b.hush > now) continue; for (let j = i + 1; j < N; j++) { const q = L[j]; if (q.eat || q.al < .3 || q.hush > now || (!i && m < .98)) continue; const d = Math.hypot(b.sx - q.sx, b.sy - q.sy); if (d > (b.sr + q.sr) * .96) continue; const [s, g] = b.sr < q.sr ? [b, q] : [q, b]; if (!s.i || g.eat || g.sr > .046 * H) continue; const r = s.sr / H * g.z; s.eat = g; g.r = Math.cbrt(g.r ** 3 + r ** 3); g.wob = .05; } }
    if (mWas > .9 && ptr.on) { const b = at(px, py); cur(b && b.i >= 0 && document.elementFromPoint(ptr.x, ptr.y)?.closest("a,button,input,textarea,form,.cm-menu") == null); } else cur(m < .1 && ptr.on && Math.hypot(px - L[0].sx, py - L[0].sy) < L[0].sr);
  }
  let pointing = false; const cur = v => { v = !!v; if (v !== pointing) { pointing = v; document.documentElement.style.cursor = v ? "pointer" : ""; } };

  /* 現在每一顆在畫面的哪裡、多大 */
  function place(m, dt, T, intro) {
    const U0 = unit(W, H, tall), flat = low(), q = (performance.now() - gT) / 1000, G = q < 2.95, R0 = tall ? .18 * U0 : (flat ? .115 : .088) * H, s = H / U0 > 1.2 ? .74 : 1;
    const hx = W * .5, hy = (tall ? .46 : flat ? .335 : .5) * H, go = tall ? [W * .5, H * .165] : [W * .135, H * .42], far = tall ? [W * .5, H * .20] : [W * .185, H * .35];
    for (const b of L) {
      let x = W * .5 + b.x / b.z * H, y = FY * H + b.y / b.z * H, r = b.r / b.z * H * s, al = b.a * w(.40, .56, b.z) * mix(.62, 1, w(2.6, 1.2, b.z)), ho = 0, wo = b.wob;
      if (!b.i) {      // 大水滴：往前靠近、越分越小，最後自己也變成天上的一顆
        const t = w(.10, .52, m), R = Math.cbrt(mix((R0 * (1 + .42 * w(0, .42, m))) ** 3, r ** 3, t)), e = w(.30, .96, m); const on = ptr.on && m < .5 && Math.hypot(ptr.x * W / innerWidth - hx, ptr.y * W / innerWidth - hy) < R * 1.25 ? 1 : 0; hov += (on - hov) * (1 - Math.exp(-Math.max(.005, dt) * 9));
        x = mix(hx, x, e); y = mix(hy, y, e); r = R; al = mix(1, al, e); ho = hov; wo = mix(.0058 + .010 * hov + .030 * Math.sin(Math.PI * sat(m / .6)), b.wob, e);
      } else if (b.i > FREE) {
        const a0 = .10 + .34 * rank[b.i], e = sat((m - a0) / (.95 - a0)), f = 1 - Math.pow(1 - e, 2.3), d = Math.hypot(x - hx, y - hy) || 1, Rb = R0 * (1 + .42 * w(0, .42, m)) * (1 - .5 * w(.10, .5, m)); x = mix(hx + (x - hx) / d * Rb * .62, x, f); y = mix(hy + (y - hy) / d * Rb * .62, y, f); r *= w(0, .16, e) * (1 + .5 * Math.sin(Math.PI * sat(e * 1.15)) * b.k); al = e > 0 ? mix(1, al, f) : 0; wo += .05 * (1 - e) * w(0, .1, e);
      }
      if (G) {      // 送出：全部收成一顆，往雲海深處飛去
        const g = b.i ? w(.03 + .55 * b.k, .62 + .62 * b.k, q) : w(0, .5, q), f = w(1.62, 3.0, q), z = 1 / (1 + 15 * f * f); if (b.i) { x = mix(x, go[0], g); y = mix(y, go[1], g); r *= 1 - w(.72, 1, g); if (q > 1.4) al = 0; }
        else { r = mix(r, (tall ? .145 * U0 : .076 * H) * Math.cbrt(w(.1, 1.35, q)), g) * z; x = mix(mix(x, go[0], g), far[0], 1 - z); y = mix(mix(y, go[1], g), far[1], 1 - z); al = mix(al, 1, g) * (1 - w(.72, 1, f)); wo = .008 + .05 * Math.exp(-Math.abs(q - 1.0) * 2.4); }
      }
      b.sx = x; b.sy = y; b.sr = Math.max(r, .01); b.al = al * (b.i ? intro : 1); b.ho = ho; b.wo = wo;
    }
    if (!G && gT > 0) { gT = -1e9; gE = performance.now(); L.forEach(b => { put(b, true); b.z = mix(.8, 2.4, rnd()); b.x = (rnd() - .5) * asp * b.z; b.y = mix(-.40, .52, rnd()) * b.z; const h = hit(b.x / b.z, b.y / b.z, 1), e = 1.25 / Math.max(h[0], .2); if (e > 1) { b.x += h[1] * (e - 1) * b.z; b.y += h[2] * (e - 1) * b.z; } b.a = .12 - .45 * b.k; b.z += .25; }); L.forEach(b => { b.al = 0; }); }
  }
  return {
    P, noise, list: L, big: L[0], size(x, y, t) { W = x; H = y; tall = t; const q = x / y; if (Math.abs(q - asp) > .02) { for (const b of L) b.x *= q / asp; asp = q; } },
    gather() { gT = performance.now(); }, busy: () => performance.now() - gT < 3200, gust(v) { gust = v; }, nudge(x, y, v = .05, far = .34) { const k = W / innerWidth; nudge(x * k, y * k, v, far); },
    /* keep(x, y) ＝ 這個位置的水滴要多淡（字的後面淡一點） */
    draw(tex, m, dt, T, intro, sk, gd, lum, keep) {
      step(m, dt, T); place(m, dt, T, intro); const kn = .0050 * H, V = []; for (const b of L) { if (b.al < .01 || b.sr < .7 || b.sx < -b.sr || b.sx > W + b.sr || b.sy < -b.sr || b.sy > H + b.sr) continue; b.n = V.length; V.push(b); }
      V.forEach((b, i) => { B[i * 4] = b.sx; B[i * 4 + 1] = b.sy; B[i * 4 + 2] = b.sr; B[i * 4 + 3] = Math.min(1, b.al * (b.sr > .05 * H ? 1 : keep(b.sx / W, b.sy / H))); E[i * 4] = b.ho; E[i * 4 + 1] = b.wo; E[i * 4 + 2] = b.ph * (b.i ? 1 : 0); E[i * 4 + 3] = b.i ? 2.2 : 1; });
      let n = 0; for (const b of V) { const c = []; for (const q of V) { if (q === b) continue; const g = Math.hypot(b.sx - q.sx, b.sy - q.sy) - b.sr - q.sr; if (g < kn * 5) c.push([g, q.n]); } if (c.length > 8) c.sort((p, q) => p[0] - q[0]).length = 8; const o = n++ * 10; for (let j = 0; j < 8; j++) I[o + j] = c[j]?.[1] ?? 0; I[o + 8] = b.n; I[o + 9] = c.length; }
      if (!n) return; gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, I, 0, n * 10); gl.useProgram(P.p); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, noise); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, tex);
      K.set(P, { S: [W, H], T, kn, am: .045, sk, gd, lum }); gl.uniform4fv(P.u.B, B, 0, V.length * 4); gl.uniform4fv(P.u.E, E, 0, V.length * 4); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.bindVertexArray(null); gl.disable(gl.BLEND);
    }
  };
}
