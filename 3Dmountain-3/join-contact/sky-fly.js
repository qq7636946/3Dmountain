/* 聯絡我們的場景（2027-01-02 第四版，只有兩段）：在雲海上空，鏡頭朝哪就往哪飛，一直線往前推，不左右飄、不跟滑鼠晃。
   雲先用大氣模擬長出來、再用光線追蹤算成照片：這條直線上五個地方，每個地方前後幾排雲各一張、都帶深度，近的走得快、遠的走得慢。
   停著的時候也還在很慢地往前；水滴在 dew.js。 */
import { kit, mix, sat, w, unit, low, wideTab } from "./kit.js?v=1";
import { dew } from "./dew.js?v=1";
import { MAP } from "./fly/map.js?v=1";
const V = "?v=1", DIR = "join-contact/", RAD = Math.PI / 180;
/* 鏡位：從哪裡出發、朝哪飛；沿路五個地方各離起點多遠、多高、往下看幾度 */
const FROM = [9300, 6400], KM = [0, 1400, 2850, 4350, 5900], UP = [3250, 3160, 3060, 2960, 2870], WIDE = { ya: -14, pi: [8, 7.7, 7.3, 6.9, 6.5], fov: 45.4, as: 2048 / 1152 }, TALL = { ya: -19, pi: [11, 10.6, 10.1, 9.6, 9.1], fov: 62, as: 900 / 1600 };
/* 停著的時候往前漂：一開始每秒 11 公尺，越來越慢，最多 480 公尺 */
const DRIFT = [480, 44];
/* 兩段的字在哪裡（場景在字的後面自己暗下來，像雲影）：中心、範圍（0–1，由左下算起）；前一組電腦，後一組手機 */
const SHADE = [[[.5, .22, .46, .46], [.15, .50, .36, .74]], [[.5, .24, 1.0, .46], [.4, .22, 1.2, .46]]];

/* 天和海：和算雲的時候同一條公式 */
const SKY = `#version 300 es
precision highp float;in vec2 v;out vec4 C;uniform float T;uniform vec3 eye,r,u,f;uniform vec4 lens;uniform sampler2D wave;const vec3 SUN=vec3(-.872092,.217440,.438371);
vec3 tm(vec3 x){x=max(x,0.)*.84;return pow(clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.),vec3(.4545));}
vec3 air(vec3 d){vec3 S=SUN;float c=clamp(d.z,0.,1.),q=pow(c,.40),g=clamp(dot(d,S),0.,1.),k=clamp(dot(d.xy,S.xy)/.898794,-1.,1.)*.5+.5;k*=k;k*=k;float g2=g*g,g5=g2*g2*g,g40=pow(g,40.);
return vec3(.150,.290,.455)*(1.-q)+vec3(.006,.036,.125)*q+vec3(.56,.47,.36)*exp(-c*9.)*(.05+.78*k)+vec3(1.,.82,.60)*(g5*.085+g40*.28);}
void main(){vec3 d=normalize(f+r*(v.x*2.-1.)*lens.x+u*(v.y*2.-1.)*lens.y);if(d.z>=0.){C=vec4(tm(air(d)),1.);return;}
float t=-eye.z/min(d.z,-.002);vec2 p=(eye.xy+d.xy*t)/1000.;float e=1.-exp(-pow(t/26000.,1.3)),n1=1.-smoothstep(9.,42.,t/1000.),n2=1.-smoothstep(2.5,12.,t/1000.);
vec2 s=(texture(wave,p*.31+vec2(T*.0016,-T*.0011)).rg-.5)*.55*n1+(texture(wave,p.yx*1.13+vec2(-T*.0042,T*.0031)).rg-.5)*.75*n1+(texture(wave,p*4.3+vec2(T*.010,T*.007)).rg-.5)*.85*n2;vec3 N=normalize(vec3(s*.30,1.));float fr=.02+.98*pow(1.-max(dot(N,-d),0.),5.);vec3 q=reflect(d,N);q.z=abs(q.z)+.07;
vec3 S=SUN,c=vec3(.008,.036,.062)*(.7+.6*texture(wave,p*.07).b)+air(normalize(q))*min(fr,.5)*.9;c+=vec3(1.,.80,.56)*pow(max(dot(normalize(S-d),N),0.),90.)*.9;vec3 h=air(vec3(d.xy,0.));c=mix(c,h*mix(vec3(.76,.88,.95),vec3(1.),smoothstep(-.11,-.002,d.z)),e);C=vec4(tm(c),1.);}`;

/* 一排雲：照片的每一小格照深度放回原來的地方。e0 r0 u0 f0 ＝ 這張照片的鏡頭，eye r u f ＝ 現在的鏡頭 */
const V3 = `#version 300 es
precision highp float;precision highp sampler2D;layout(location=0) in vec2 tile;uniform sampler2D dep;uniform vec2 grid,tan0,zr;uniform vec3 e0,r0,u0,f0,eye,r,u,f;uniform vec4 at,rect,lens;out vec2 uv,g;out float W;
vec3 P(vec2 a){vec2 h=.5/grid,s=clamp(a,h,1.-h),n=vec2(a.x*2.-1.,1.-a.y*2.)*tan0;float z=1000./mix(zr.x,zr.y,textureLod(dep,at.xy+s*at.zw,0.).r);vec3 d=e0+normalize(f0+r0*n.x+u0*n.y)*z-eye;return vec3(dot(d,r),dot(d,u),dot(d,f));}
vec2 Q(vec2 a){vec3 p=P(a);return p.xy/max(p.z,1.);}
void main(){vec2 a=(tile*8.+vec2(gl_VertexID%9,gl_VertexID/9))/grid,h=1./grid;g=a;uv=(a-rect.xy)/(rect.zw-rect.xy);vec3 p=P(a);gl_Position=vec4(p.xy/lens.xy,0.,p.z);
vec2 x=(Q(a+vec2(h.x,0.))-Q(a-vec2(h.x,0.)))/(4.*h.x*tan0.x),y=(Q(a+vec2(0.,h.y))-Q(a-vec2(0.,h.y)))/(4.*h.y*tan0.y);float s=dot(x,x)+dot(y,y),d=dot(x,x)-dot(y,y),c=dot(x,y);W=(1.-smoothstep(2.,4.4,sqrt(.5*(s+sqrt(d*d+4.*c*c)))))*smoothstep(.06,.34,x.y*y.x-x.x*y.y);}`;
const F3 = live => `#version 300 es
precision highp float;in vec2 uv,g;in float W;out vec4 C;uniform sampler2D pic,wave;uniform vec4 rect;uniform float k,T,life;
void main(){vec2 e=min(g,1.-g);${live ? `
vec4 c;if(life>0.){vec2 m=(texture(wave,g*vec2(1.7,1.)*.55+life).rb-vec2(.5,.38))*vec2(.0046,.0068)*life/(rect.zw-rect.xy);float h=fract(T*.055),i=fract(h+.5);c=mix(texture(pic,uv+m*(h-.5)),texture(pic,uv+m*(i-.5)),abs(h*2.-1.));}else c=texture(pic,uv);` : "vec4 c=texture(pic,uv);"}
float o=1.-pow(1.-c.a*W*smoothstep(0.,.03,min(e.x,e.y))*.985,k);C=vec4(c.rgb*o,o);}`;

/* 畫面合成：字後面的雲影、大水滴背後透出來的光、左上角向陽的那一點亮 */
const COPY = `#version 300 es
precision highp float;uniform sampler2D A;uniform vec4 d0,b0;uniform vec2 S;uniform float dim,glow;in vec2 v;out vec4 C;
void main(){vec3 col=texture(A,v).rgb;float m=dim*(1.-smoothstep(.18,1.,length((v-d0.xy)/d0.zw)));col*=mix(vec3(1.),vec3(.25,.36,.49),m);
if(b0.w>.01){float d=length(vec2(v.x,1.-v.y)*S-b0.xy)/(b0.z*2.35);col+=vec3(.42,.70,.92)*exp(-d*d*1.35)*b0.w*glow*.135*(1.-.35*m);}
col+=vec3(.32,.46,.60)*exp(-length((v-vec2(.14,.86))*vec2(1.,1.35))*2.1)*glow*.055;col+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;C=vec4(col,1.);}`;

const axes = (ya, pi) => { const a = ya * RAD, b = pi * RAD, c = Math.cos(b), s = Math.sin(b); return { f: [Math.sin(a) * c, Math.cos(a) * c, -s], r: [Math.cos(a), -Math.sin(a), 0], u: [Math.sin(a) * s, Math.cos(a) * s, c] }; };
/* 五個地方之間的高度、角度：平滑地接過去 */
const curve = (L, i) => { const a = Math.min(3, Math.floor(i)), t = i - a, v = n => L[n], p0 = a ? v(a - 1) : 2 * v(0) - v(1), p1 = v(a), p2 = v(a + 1), p3 = a < 3 ? v(a + 2) : 2 * v(4) - v(3); return p1 + .5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0))); };

export async function sky(gl, { phone, step }) {
  const K = kit(gl, phone), D = dew(gl, K, phone), P = { sky: K.begin(SKY), lay: K.begin(F3(!phone), V3), copy: K.begin(COPY) }, F = K.target(), HALF = K.target(), m_ = phone ? "-m" : "", U = { pic: 0, dep: 1, wave: 2, A: 6, Q: 6, Z: 7 }, S = MAP[phone ? "tall" : "wide"], way = phone ? TALL : WIDE;
  const G = phone ? [72, 128] : [128, 72], TX = G[0] / 8, KEYS = S.key, all = KEYS.flat();
  let done = 0; const one = async (f, u, o) => { const im = await K.image(DIR + f + V); const t = K.tex(u, im, o); step(++done / (all.length + 2)); return t; };
  /* 有雲的格子：每一張的格子接在一起，畫的時候只畫自己那一段 */
  const cells = []; for (const l of all) { l.a = cells.length / 2; const b = atob(l.t); for (let i = 0; i < G[0] * G[1] / 64; i++) if (b.charCodeAt(i >> 3) >> 7 - (i & 7) & 1) cells.push(i % TX, i / TX | 0); l.n = cells.length / 2 - l.a; }
  const vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(), ix = []; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const i = y * 9 + x; ix.push(i, i + 1, i + 9, i + 9, i + 1, i + 10); }
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(cells), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribDivisor(0, 1); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(ix), gl.STATIC_DRAW); gl.bindVertexArray(null);
  /* 水滴裡的倒像：縮到 1/4，再一層一層縮小 */
  const MIP = { fb: gl.createFramebuffer(), t: null, w: 0, h: 0, size(a, b) { if (MIP.w === a && MIP.h === b) return; MIP.w = a; MIP.h = b; if (MIP.t) gl.deleteTexture(MIP.t); MIP.t = gl.createTexture(); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, MIP.t); gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(a, b))) + 1, gl.RGBA8, a, b); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.bindFramebuffer(gl.FRAMEBUFFER, MIP.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, MIP.t, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); } };
  await Promise.all([...all.map(async l => { l.tex = await one(`fly/${l.f}.webp`, 0, { mip: false }); l.ty = Math.tan((l.v || way.fov) * RAD / 2); }), one(`fly/depth${m_}.webp`, 1, { mip: false }), one("land/wave.webp", 2, { rep: true, an: 4 }), ...Object.values(P).map(q => K.ready(q, U)), K.ready(D.P, U)]);

  const head = axes(way.ya, 0).f, KEY = KM.map((s, i) => ({ e: [FROM[0] + head[0] * s, FROM[1] + head[1] * s, UP[i]], ...axes(way.ya, way.pi[i]), ty: Math.tan(way.fov * RAD / 2), as: way.as }));
  const calm = matchMedia("(prefers-reduced-motion: reduce)"); let W = 1, H = 1, tall = phone, born = 0, prev = 0, drift = 0;
  /* m ＝ 走到第幾段（0～1），drift ＝ 停著的時候多走的公尺 */
  function pose(m) {
    const s = KM[4] * sat(m) + drift; let a = 0; while (a < 3 && s > KM[a + 1]) a++; const i = Math.min(4, a + (s - KM[a]) / (KM[a + 1] - KM[a])), key = KEY[0], ty = Math.min(Math.tan((phone ? 58 : 42) * RAD / 2), .955 * key.ty * key.as / (W / H));
    return { i, e: [FROM[0] + head[0] * s, FROM[1] + head[1] * s, curve(UP, i)], ...axes(way.ya, curve(way.pi, i)), lens: [ty * W / H, ty, 0, 0] };
  }
  function clouds(c, a, t, T) {
    /* 下一張先慢慢疊上來，這一張等下一張蓋滿了才退：畫面邊邊不會露出洞 */
    /* 最靠近的那一排換得早：離太近的照片會被拉扯 */
    const on = q => Math.log(1 - .985 * q) / Math.log(.015), L = [], add = (k, l, n) => { if (k > .002) L.push([l, k, n]); }; for (const l of KEYS[a]) add(on(l.s ? w(.995, .76, t) : w(.66, .44, t)), l, KEY[a]); for (const l of KEYS[a + 1]) add(on(l.s ? w(.05, .55, t) : w(.14, .46, t)), l, KEY[a + 1]); L.sort((x, y) => y[0].s - x[0].s);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.activeTexture(gl.TEXTURE0); K.set(P.lay, { grid: G, eye: c.e, r: c.r, u: c.u, f: c.f, lens: c.lens, T });
    for (const [l, k, n] of L) { if (!l.n) continue; gl.bindTexture(gl.TEXTURE_2D, l.tex); gl.vertexAttribPointer(0, 2, gl.UNSIGNED_BYTE, false, 0, l.a * 2); K.set(P.lay, { k, life: sat((l.z[1] - .1) * 4), rect: l.r, zr: l.z, at: phone ? [l.d / S.n, 0, 1 / S.n, 1] : [0, l.d / S.n, 1, 1 / S.n], tan0: [l.ty * n.as, l.ty], e0: n.e, r0: n.r, u0: n.u, f0: n.f }); gl.drawElementsInstanced(gl.TRIANGLES, 384, gl.UNSIGNED_BYTE, 0, l.n); }
    gl.bindVertexArray(null); gl.disable(gl.BLEND);
  }
  const half = (a, b) => { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, a.fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, b.fb); gl.blitFramebuffer(0, 0, a.w, a.h, 0, 0, b.w, b.h, gl.COLOR_BUFFER_BIT, gl.LINEAR); };
  return {
    long: [1.75], dew: D, pose,
    size(a, b) { W = a; H = b; tall = a / b < .9; const k = Math.min(1, Math.sqrt((phone ? 1.5e6 : 2.1e6) / (a * b))), x = Math.round(a * k), y = Math.round(b * k); F.size(x, y); HALF.size(x >> 1, y >> 1); MIP.size(x >> 2, y >> 2); D.size(a, b, tall); },
    gather() { D.gather(); }, gust: v => D.gust(v), nudge: (...a) => D.nudge(...a),
    draw(m, T) {
      const now = performance.now(); if (!born) born = prev = now; const dt = Math.min(.05, (now - prev) / 1000 || .016); prev = now; const intro = w(.12, 1.25, (now - born) / 1000);
      drift = calm.matches ? 0 : DRIFT[0] * (1 - Math.exp(-T0(T) / DRIFT[1]));
      const c = pose(m), a = Math.min(3, Math.floor(c.i)); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.disable(gl.DEPTH_TEST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, F.fb); gl.viewport(0, 0, F.w, F.h); K.set(P.sky, { eye: c.e, r: c.r, u: c.u, f: c.f, lens: c.lens, T }); K.full(); clouds(c, a, c.i - a, T); half(F, HALF); half(HALF, MIP); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, MIP.t); gl.generateMipmap(gl.TEXTURE_2D);
      const j = Math.round(sat(m)), q = SHADE[tall ? 1 : 0], sh = tall && j === 1 && wideTab() ? [.20, .82, .80, .30] : q[j], big = D.big, keep = (x, y) => { if (j) return 1; const k = j ? [sh[0] + (tall ? 0 : .07), sh[1], sh[2] * .42, sh[3] * .30] : [sh[0], sh[1], sh[2] * .46, sh[3] * .30]; return .55 + .45 * w(.72, 1.3, Math.hypot((x - k[0]) / k[2], (1 - y - k[1]) / k[3])); };
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.bindTexture(gl.TEXTURE_2D, F.t); K.set(P.copy, { d0: sh, S: [W, H], b0: [big.sx, big.sy, Math.max(1, big.sr), big.al * w(.03, .07, big.sr / H)], glow: intro, dim: Math.max(0, 1 - w(.18, .62, Math.abs(m - j))) * (j ? 0 : .84) }); K.full();
      D.draw(MIP.t, m, dt, T, intro, [.50, .60, .72], [.24, .36, .50], [.94, .20], keep);
    }
  };
}
/* 場景的時鐘從 20 秒開始 */
const T0 = T => Math.max(0, T - 20);
