/* 聯繫提案的場景（2027-01-02 第三版）：飛在雲海上，往下穿過雲，落在新竹。
   雲先用大氣模擬長出來、再用光線追蹤算成照片。同一個鏡位前後幾排雲各算一張，每一張都有深度：往前飛或滑鼠微移的時候，近的走得快、遠的走得慢，
   雲的邊緣透出去就是後面真正的那一排，加上景深微水珠穿梭雲間，立體層次自然浮現。
   新竹那一張是公開的地形高程資料（頭前溪口、平原、後面的山），落地後浮現持續呼吸的水文座標波紋與垂直光絲錨點。 */
import { kit, mix, sat, w, unit, low, wideTab } from "./kit.js?v=1";
import { drops } from "./drop-sky.js?v=2";
import { mist } from "./mist.js?v=1";
import { MAP } from "./above/map.js?v=1";
const V = "?v=1", DIR = "join-contact/", RAD = Math.PI / 180;
/* 鏡位：站的地方（公尺；x 東、y 北、z 上）、朝哪、往下幾度 */
const WIDE = [[9300, 6400, 3250, -14, 8], [9200, 7800, 3180, -14.6, 7.7], [9100, 9250, 3110, -16, 7.3], [9030, 10700, 3050, -17.8, 7], [9000, 12100, 3000, -20, 6.5]], TALL = WIDE.map((a, i) => [a[0], a[1], a[2], ...[[-19, 11], [-20.5, 10.5], [-23, 10], [-26.5, 9.5], [-31, 9]][i]]);
const LAND = { wide: [-4200, 1200, 2700, 114, 14, 50], tall: [-4200, 1200, 2700, 127.7, 23, 64] }, PIN = [4200, -5300, 12];      // 圖釘：新竹市區
/* 四站的字在哪裡（場景在字的後面自己暗下來，像雲影）：中心、範圍（0–1，由左下算起）；前一組電腦，後一組手機 */
const SHADE = [[[.5, .22, .46, .46], [.08, .52, .62, 1.05], [.5, .26, .66, .44], [.08, .48, .62, 1.0]], [[.5, .24, 1.0, .46], [.4, .22, 1.2, .46], [.5, .34, 1.1, .80], [.4, .20, 1.2, .46]]];

/* 天和海：和算雲的時候同一條公式 */
const SKY = `#version 300 es
precision highp float;in vec2 v;out vec4 C;uniform float world,T;uniform vec3 eye,r,u,f;uniform vec4 lens;uniform sampler2D wave,far;const vec3 SUN=vec3(-.872092,.217440,.438371),SUN2=vec3(.793589,.421954,.438371);
vec3 tm(vec3 x){x=max(x,0.)*.84;return pow(clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.),vec3(.4545));}
vec3 air(vec3 d){vec3 S=world<.5?SUN:SUN2;float c=clamp(d.z,0.,1.),q=pow(c,.40),g=clamp(dot(d,S),0.,1.),k=clamp(dot(d.xy,S.xy)/.898794,-1.,1.)*.5+.5;k*=k;k*=k;float g2=g*g,g5=g2*g2*g,g40=pow(g,40.);
return vec3(.150,.290,.455)*(1.-q)+vec3(.006,.036,.125)*q+vec3(.56,.47,.36)*exp(-c*9.)*(.05+.78*k)+vec3(1.,.82,.60)*(g5*.085+g40*.28);}
/* 新竹的天邊再放一排遠雲 */
vec4 bank(vec3 d){if(world<.5)return vec4(0.);float e=asin(clamp(d.z,-1.,1.))+sqrt(2.*eye.z/6371000.);vec2 u=vec2(.5-(atan(d.x,d.y)-1.9897)/2.0944,1.-((e-.0436)/.22907+.5));if(min(min(u.x,u.y),1.-max(u.x,u.y))<=0.)return vec4(0.);vec4 t=textureLod(far,u,0.);return vec4(pow(max(t.rgb,0.),vec3(2.2))*vec3(1.05,1.02,1.)*.95,t.a*smoothstep(0.,.08,min(u.x,1.-u.x)));}
void main(){vec3 d=normalize(f+r*(v.x*2.-1.)*lens.x+u*(v.y*2.-1.)*lens.y);vec4 k=bank(d);if(d.z>=0.){vec3 c=air(d);C=vec4(tm(mix(c,mix(k.rgb,c,.24),k.a)),1.);return;}
float t=-eye.z/min(d.z,-.002);vec2 p=(eye.xy+d.xy*t)/1000.;float e=1.-exp(-pow(t/26000.,1.3)),n1=1.-smoothstep(9.,42.,t/1000.),n2=1.-smoothstep(2.5,12.,t/1000.);
vec2 s=(texture(wave,p*.31+vec2(T*.0016,-T*.0011)).rg-.5)*.55*n1+(texture(wave,p.yx*1.13+vec2(-T*.0042,T*.0031)).rg-.5)*.75*n1+(texture(wave,p*4.3+vec2(T*.010,T*.007)).rg-.5)*.85*n2;vec3 N=normalize(vec3(s*.30,1.));float fr=.02+.98*pow(1.-max(dot(N,-d),0.),5.);vec3 q=reflect(d,N);q.z=abs(q.z)+.07;
vec3 S=world<.5?SUN:SUN2,c=vec3(.008,.036,.062)*(.7+.6*texture(wave,p*.07).b)+air(normalize(q))*min(fr,.5)*.9;c+=vec3(1.,.80,.56)*pow(max(dot(normalize(S-d),N),0.),90.)*.9;vec3 h=air(vec3(d.xy,0.));c=mix(c,h*mix(vec3(.76,.88,.95),vec3(1.),smoothstep(-.11,-.002,d.z)),e);C=vec4(tm(mix(c,mix(k.rgb,h,.24),k.a*smoothstep(-.05,-.012,d.z))),1.);}`;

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

/* 水滴落在新竹時：貼合地表的透視座標光圈 + 持續向外呼吸的水文漣漪 */
const VR = `#version 300 es
precision highp float;uniform vec3 eye,r,u,f,pin;uniform vec4 lens,ring;out vec2 p;void main(){p=(vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.)*1.48;vec3 d=vec3(pin.xy+p*ring.x,pin.z)-eye;gl_Position=vec4(dot(d,r)/lens.x,dot(d,u)/lens.y,0.,dot(d,f));}`,
FR = `#version 300 es
precision highp float;in vec2 p;uniform vec4 ring;out vec4 C;
void main(){
  float l=length(p);if(l>1.46)discard;
  float T=ring.z,ld=ring.w,q=(l-1.)/.054,q2=(l-.58)/.046;
  /* 落地瞬間的雙環 + 落地後持續緩慢擴散的三重水文波 */
  float burst=(exp(-q*q)*.56+exp(-q2*q2)*.32)*(1.-.68*smoothstep(.5,1.,ld));
  float live=0.;
  for(int i=0;i<3;i++){
    float ph=fract(T*.15-float(i)*.3333);
    float rad=.16+ph*1.18;
    float wv=exp(-pow((l-rad)/(.032+.024*ph),2.));
    live+=wv*sin(ph*3.14159)*.42;
  }
  /* 內圈精密刻度環與中心接觸光點 */
  float c2=(p.x*p.x-p.y*p.y)/max(l*l,1e-4), notch=.55+.45*smoothstep(.2,.85,abs(c2));
  float ret=exp(-pow((l-.24)/.018,2.))*.48*notch;
  float core=exp(-l*l*48.)*.62+.09*(1.-smoothstep(0.,1.05,l));
  float g=(burst+(live+ret+core)*smoothstep(.15,.95,ld))*ring.y;
  vec3 col=mix(vec3(.56,.85,1.),vec3(.88,.97,1.),smoothstep(1.1,.08,l));
  C=vec4(col*g,0.);
}`;

/* 新竹地表至懸浮水滴之間的垂直光學錨絲 */
const VS_STEM = `#version 300 es
precision highp float;uniform vec4 stem;uniform vec2 S;out vec2 q;
void main(){
  vec2 a=vec2(gl_VertexID&1,gl_VertexID>>1);
  float w=max(stem.w,2.5), x=stem.x+(a.x*2.-1.)*w, y=mix(stem.y,stem.z,a.y);
  q=vec2(a.x*2.-1.,a.y);
  vec2 v=vec2(x/S.x,1.-y/S.y);
  gl_Position=vec4(v*2.-1.,0.,1.);
}`,
FS_STEM = `#version 300 es
precision highp float;in vec2 q;uniform float stemA,T;out vec4 C;
void main(){
  float core=exp(-q.x*q.x*5.2), glow=exp(-q.x*q.x*1.15)*.38;
  float pulse=.78+.22*sin(q.y*6.283-T*2.4);
  float ends=smoothstep(0.,.14,q.y)*smoothstep(1.,.82,q.y);
  float dot0=exp(-q.x*q.x*3.4)*exp(-q.y*q.y*38.)*.85;
  float a=((core+glow)*ends*pulse+dot0)*stemA;
  C=vec4(vec3(.78,.94,1.)*a,0.);
}`;

/* 雲海與山谷間的景深微水珠（單次 Instanced 繪製，近處散景柔焦、遠處清透） */
const VB = `#version 300 es
precision highp float;layout(location=0) in vec4 a;layout(location=1) in vec4 b;uniform vec2 S;out vec2 q,v;flat out vec4 A,B;
void main(){
  vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  float e=a.z+a.w*1.3+2.;q=p*e;vec2 s=a.xy+q;
  v=vec2(s.x/S.x,1.-s.y/S.y);A=a;B=b;
  gl_Position=vec4(v*2.-1.,0.,1.);
}`,
FB = `#version 300 es
precision highp float;in vec2 q,v;flat in vec4 A,B;out vec4 C;uniform sampler2D Q;uniform vec2 S;uniform float T;
void main(){
  float r=A.z,b=A.w,l=length(q),k=l/max(r,.5);vec2 n=q/max(l,1e-3);
  float soft=max(b,.7),cov=1.-smoothstep(r-soft,r+soft,l);if(cov<.003)discard;
  float x=min(k,.995),z=sqrt(1.-x*x),bk=clamp(b/max(r,1.),0.,1.5);
  vec2 ctr=vec2(A.x/S.x,1.-A.y/S.y),g=ctr+vec2(-n.x,n.y)*x*(.48+.52*x*x)*vec2(S.x>S.y?.26:.38,.32);
  g=1.-abs(1.-abs(g));
  vec3 c=texture(Q,g).rgb*1.08,bg=texture(Q,clamp(v,0.,1.)).rgb;
  float lit=dot(n,vec2(-.62,-.78)),wd=.09+bk*.52,e1=(1.-k)/wd,ring=exp(-e1*e1)/(1.+bk*3.6);
  c+=vec3(.86,.95,1.)*ring*(.32+.58*smoothstep(-.3,1.,lit)+.30*smoothstep(.3,1.,-lit));
  vec2 h=q-vec2(-.62,-.78)*.42*r;float s0=max(r*.11,.8),s2=s0*s0+b*b*.34;
  c+=vec3(.96,.99,1.)*exp(-dot(h,h)/s2)*min(1.,s0*s0/s2*2.)*.82;
  c+=vec3(.75,.91,1.)*.18*smoothstep(.25,1.1,bk)*exp(-pow((k-.80)/.24,2.));
  c=mix(c,bg*1.12+.03,.52*smoothstep(.22,1.2,bk));
  float al=cov*B.x*mix(1.,.78,smoothstep(.2,1.1,bk));
  C=vec4(c*al,al);
}`;

/* 畫面合成：雲影壓暗（保留文字清晰）＋向陽大氣柔輝＋水滴背後的雲霧散射光暈 */
const COPY = `#version 300 es
precision highp float;uniform sampler2D A;uniform vec4 d0,b0,b1,b2,b3;uniform vec2 S;uniform float dim,glow;in vec2 v;out vec4 C;
float aura(vec2 P,vec4 b){if(b.z<1.||b.w<.01)return 0.;float d=length(P-b.xy)/(b.z*2.35);return exp(-d*d*1.35)*b.w;}
void main(){
  vec3 col=texture(A,v).rgb;
  float m=dim*(1.-smoothstep(.18,1.,length((v-d0.xy)/d0.zw)));
  col*=mix(vec3(1.),vec3(.25,.36,.49),m);
  /* 水滴背後微透的雲霧焦散光暈，讓水珠真正融進大氣層 */
  vec2 P=vec2(v.x,1.-v.y)*S;
  float au=(aura(P,b0)+aura(P,b1)+aura(P,b2)+aura(P,b3))*glow;
  col+=vec3(.42,.70,.92)*au*.135*(1.-.35*m);
  /* 左上向陽高空微散射 */
  float sunG=exp(-length((v-vec2(.14,.86))*vec2(1.,1.35))*2.1)*glow;
  col+=vec3(.32,.46,.60)*sunG*.055;
  col+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;
  C=vec4(col,1.);
}`;

const axes = (ya, pi) => { const a = ya * RAD, b = pi * RAD, c = Math.cos(b), s = Math.sin(b); return { f: [Math.sin(a) * c, Math.cos(a) * c, -s], r: [Math.cos(a), -Math.sin(a), 0], u: [Math.sin(a) * s, Math.cos(a) * s, c] }; };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export async function above(gl, { phone, step }) {
  const K = kit(gl, phone), D = drops(gl);
  const P = { sky: K.begin(SKY), lay: K.begin(F3(!phone), V3), ring: K.begin(FR, VR), stem: K.begin(FS_STEM, VS_STEM), beads: K.begin(FB, VB), copy: K.begin(COPY) };
  const M = mist(gl, fs => P.mist = K.begin(fs), (q, o) => K.set(q, o)), F = K.target(), HALF = K.target(), SMALL = K.target(), m_ = phone ? "-m" : "", U = { pic: 0, dep: 1, wave: 2, far: 3, cloud: 4, A: 6, Q: 6 }, S = MAP[phone ? "tall" : "wide"];
  const G = phone ? [72, 128] : [128, 72], TX = G[0] / 8, KEYS = S.key, all = KEYS.flat();
  let done = 0; const one = async (f, unit, o) => { const im = await K.image(DIR + f + V); const t = K.tex(unit, im, o); step(++done / (all.length + 4)); return t; };

  /* 有雲的格子：每一張的格子接在一起，畫的時候只畫自己那一段 */
  const cells = []; for (const l of all) { l.a = cells.length / 2; const b = atob(l.t); for (let i = 0; i < G[0] * G[1] / 64; i++) if (b.charCodeAt(i >> 3) >> 7 - (i & 7) & 1) cells.push(i % TX, i / TX | 0); l.n = cells.length / 2 - l.a; }
  const vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(), ix = []; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const i = y * 9 + x; ix.push(i, i + 1, i + 9, i + 9, i + 1, i + 10); }
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(cells), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribDivisor(0, 1); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(ix), gl.STATIC_DRAW); gl.bindVertexArray(null);

  /* 景深微水珠緩衝區（36 顆固定種子分佈） */
  const NB = phone ? 24 : 36, bVao = gl.createVertexArray(), bBuf = gl.createBuffer(), bData = new Float32Array(NB * 8), beads = [];
  let seed = 20270102; const rnd = () => (seed = seed * 48271 % 2147483647) / 2147483647;
  for (let i = 0; i < NB; i++) {
    const lane = i / NB, z = Math.pow(rnd(), 1.25); // z: 0 遠而清、1 近而柔焦
    beads.push({ x: (lane + (rnd() - .5) * .08 + 1) % 1, y: rnd(), z, r: mix(.0038, .021, Math.pow(z, 1.5)), ph: rnd() * 6.283, sp: mix(.006, .020, z) });
  }
  gl.bindVertexArray(bVao); gl.bindBuffer(gl.ARRAY_BUFFER, bBuf); gl.bufferData(gl.ARRAY_BUFFER, bData.byteLength, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0); gl.vertexAttribDivisor(0, 1);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16); gl.vertexAttribDivisor(1, 1);
  gl.bindVertexArray(null);

  await Promise.all([...all.map(async l => { l.tex = await one(`above/${l.f}.webp`, 0, { mip: false }); }), one(`above/depth${m_}.webp`, 1, { mip: false }), one("land/wave.webp", 2, { rep: true, an: 4 }), one(`land/far${m_}.webp`, 3, { mip: false }), one("land/cloud.webp", 4, { rep: true }), ...Object.values(P).map(q => K.ready(q, U)), K.ready(D.program)]);

  const KEY = (phone ? TALL : WIDE).map(a => ({ e: a.slice(0, 3), ...axes(a[3], a[4]), ya: a[3], pi: a[4], ty: Math.tan((phone ? 62 : 45.4) * RAD / 2), as: phone ? 900 / 1600 : 2048 / 1152 })), L0 = phone ? LAND.tall : LAND.wide;
  KEY.push({ e: L0.slice(0, 3), ...axes(L0[3], L0[4]), ya: L0[3], pi: L0[4], ty: Math.tan(L0[5] * RAD / 2), as: phone ? .6 : 2048 / 1152 });
  let W = 1, H = 1, tall = phone, drop0 = -1e9, puls = -1e9, tBorn = 0, tPrev = 0, aimIdx = -1;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)"), ptr = { tx: 0, ty: 0, x: 0, y: 0, mx: -9999, my: -9999, on: false }, hv = [0, 0, 0, 0];

  addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse" || reduce.matches) return;
    ptr.tx = (e.clientX / Math.max(1, innerWidth)) * 2 - 1;
    ptr.ty = (e.clientY / Math.max(1, innerHeight)) * 2 - 1;
    ptr.mx = e.clientX; ptr.my = e.clientY; ptr.on = true;
  }, { passive: true });
  addEventListener("pointerleave", () => { ptr.tx = 0; ptr.ty = 0; ptr.on = false; }, { passive: true });

  /* 鏡頭：雲上的那一段順著五個鏡位走（曲線），加上極輕柔的滑鼠 3D 深度視差與高空呼吸微擺；m > CUT 是新竹 */
  const curve = (i, k) => { const g = n => KEY[sat(n, 0, 4)], v = n => k < 3 ? g(n).e[k] : k === 3 ? g(n).ya : g(n).pi, a = Math.min(3, Math.floor(i)), t = i - a, p0 = a ? v(a - 1) : 2 * v(0) - v(1), p1 = v(a), p2 = v(a + 1), p3 = a < 3 ? v(a + 2) : 2 * v(4) - v(3); return p1 + .5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0))); };
  const CUT = 2.46;
  function pose(m, px = 0, py = 0) {
    const z = m > CUT, deg = phone ? 58 : 42, last = KEY[5]; let e, ya, pi;
    if (!z) { const i = sat(m * 2, 0, 4), q = sat((m - 2) / .5), s = q * q; e = [0, 1, 2].map(k => curve(i, k)); ya = curve(i, 3); pi = curve(i, 4) + s * 9; const a = axes(ya, 0).f; e = [e[0] + a[0] * 1500 * q, e[1] + a[1] * 1500 * q, e[2] - 620 * s]; }
    else { const q = 1 - w(0, 1, (m - CUT + .22) / (3 - CUT + .22)), a = axes(last.ya, 0).f; e = [last.e[0] - a[0] * 150 * q, last.e[1] - a[1] * q * 150, last.e[2] + 1500 * q]; ya = last.ya; pi = last.pi + 3 * q; }
    const ax0 = axes(ya, pi), lat = z ? 26 : 38, vrt = z ? 15 : 22;
    e = [e[0] + ax0.r[0] * px * lat + ax0.u[0] * (-py * vrt), e[1] + ax0.r[1] * px * lat + ax0.u[1] * (-py * vrt), e[2] + ax0.u[2] * (-py * vrt)];
    ya += px * (z ? .26 : .36); pi += py * (z ? .16 : .22);
    const key = z ? last : KEY[0], fit = z ? .94 : .955, ty = Math.min(Math.tan(deg * RAD / 2), fit * key.ty * key.as / (W / H));
    return { e, ...axes(ya, pi), lens: [ty * W / H, ty, 0, 0], z };
  }

  let liveSpot = [0, 0];
  const projectPin = c => { const d = PIN.map((v, i) => v - c.e[i]), z = dot(d, c.f); return [(.5 + dot(d, c.r) / z / c.lens[0] * .5) * W, (.5 - dot(d, c.u) / z / c.lens[1] * .5) * H]; };
  const spot = () => liveSpot;
  /* 水滴圖釘懸浮高度（離地表中心 1.62 倍半徑，底下留給垂直光絲） */
  const pinLift = () => { const U0 = unit(W, H, tall), rp = tall ? .050 * U0 : .026 * H; return [rp, rp * 1.62]; };

  function clouds(c, a, t, T, wd) {
    const q = w(.12, .88, t), kb = Math.log(1 - .985 * q) / Math.log(.015), L = []; for (const l of KEYS[a]) if (1 - kb > .002) L.push([l, 1 - kb, KEY[a]]); if (kb > .002) for (const l of KEYS[a + 1]) L.push([l, kb, KEY[a + 1]]); L.sort((x, y) => y[0].s - x[0].s);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.activeTexture(gl.TEXTURE0); K.set(P.lay, { grid: G, eye: c.e, r: c.r, u: c.u, f: c.f, lens: c.lens, T });
    for (const [l, k, n] of L) { if (!l.n) continue; gl.bindTexture(gl.TEXTURE_2D, l.tex); gl.vertexAttribPointer(0, 2, gl.UNSIGNED_BYTE, false, 0, l.a * 2); K.set(P.lay, { k, life: wd ? 0 : sat((l.z[1] - .1) * 4), rect: l.r, zr: l.z, at: phone ? [l.d / S.n, 0, 1 / S.n, 1] : [0, l.d / S.n, 1, 1 / S.n], tan0: [n.ty * n.as, n.ty], e0: n.e, r0: n.r, u0: n.u, f0: n.f }); gl.drawElementsInstanced(gl.TRIANGLES, 384, gl.UNSIGNED_BYTE, 0, l.n); }
    gl.bindVertexArray(null); gl.disable(gl.BLEND);
  }

  function list(m, now, dt, T, intro) {      // 每一顆水滴：[x, y, 半徑, 透明度, window, hover, wobble]
    const U0 = unit(W, H, tall), flat = low(), dpr = W / Math.max(1, innerWidth);
    const R0 = tall ? .18 * U0 : (flat ? .115 : .088) * H, a = w(.05, .95, m), b = w(1.04, 1.9, m), c = w(2.08, 2.92, m);
    const home = [W * .5, tall ? .46 * H : (flat ? .335 : .5) * H];
    const rRest = tall ? (wideTab() ? .118 : .145) * U0 : (flat ? .1 : .056) * H;
    const leftPx = Math.max(W * .115, ((window.GO_UI?.left || 0) + 36) * dpr);
    const rest = tall ? wideTab() ? [W * .82, .160 * H] : [W * .5, .31 * H] : flat ? [W * .72, .42 * H] : [leftPx + rRest, .245 * H];
    const p = [mix(home[0], rest[0], a), mix(home[1], rest[1], a)], r = mix(R0, rRest, a);
    /* 第三站商務合作：四顆水滴呈優雅的天際微弧排列 */
    const g = tall ? [[.28, .215], [.72, .215], [.28, .425], [.72, .425]] : flat ? [[.2, .29], [.4, .29], [.6, .29], [.8, .29]] : [[.20, .380], [.40, .334], [.60, .334], [.80, .380]];
    const pin = liveSpot, [rp, lift] = pinLift(), R4 = tall ? .125 * U0 : .082 * H;
    const mx = ptr.mx * dpr, my = ptr.my * dpr, inPartner = m > 1.65 && m < 2.35;

    /* 計算每一顆水滴的懸停與磁吸回饋 */
    let hit = aimIdx;
    if (hit < 0 && ptr.on && inPartner) {
      for (let i = 0; i < 4; i++) if (Math.hypot(mx - g[i][0] * W, my - g[i][1] * H) < R4 * 1.45) { hit = i; break; }
    }
    const damp = 1 - Math.exp(-Math.max(.005, dt) * 10);
    let anyHov = 0;
    for (let i = 0; i < 4; i++) {
      let tgt = inPartner ? (hit === i ? 1 : 0) : 0;
      if (!inPartner && i === 0 && ptr.on && m < 1.4) {
        const d0 = Math.hypot(mx - p[0], my - p[1]); if (d0 < r * 1.6) tgt = (1 - d0 / (r * 1.6)) * .75;
      }
      hv[i] += (tgt - hv[i]) * damp;
      if (inPartner && hv[i] > anyHov) anyHov = hv[i];
    }
    /* 分裂與聚合過程中的張力振盪能量 */
    const transWob = Math.sin(sat((m - .05) / .9) * Math.PI) * .45 + Math.sin(sat((m - 1.04) / .86) * Math.PI) * .85 + Math.sin(sat((m - 2.08) / .84) * Math.PI) * .75;
    const pPulse = (now - puls) / 1000, pulseWob = pPulse < 1.6 ? w(0, .12, pPulse) * Math.exp(-pPulse * 2.4) * .8 : 0;

    const L = g.map((q, i) => {
      const t = w(0, 1, sat(b * 1.24 - i * .08)), e = w(0, 1, sat(c * 1.2 - (i ? .0 : .1)));
      const bob = reduce.matches ? 0 : Math.sin(T * 1.15 + i * 1.7) * 4.5 * dpr * t * (1 - e) * intro;
      let x = mix(p[0], q[0] * W, t), y = mix(p[1], q[1] * H + bob, t);
      let R = i ? R4 * w(.05, .8, t) : mix(r, R4, t);
      let al = i ? w(.02, .2, t) * (1 - w(.6, 1, e)) : 1;
      const hi = hv[i];
      if (hi > .002 && e < .5) {
        const pull = hi * (1 - e) * .13, dx = ptr.on ? sat((mx - x) * pull, -14 * dpr, 14 * dpr) : 0, dy = ptr.on ? sat((my - y) * pull, -14 * dpr, 14 * dpr) : 0;
        x += dx; y += dy - hi * 6 * dpr * t * (1 - e);
        R *= 1 + .125 * hi * (inPartner ? 1 : .55);
      } else if (anyHov > .01 && inPartner) {
        const yieldK = (anyHov - hi) * t * (1 - e);
        R *= 1 - .045 * yieldK; al *= 1 - .16 * yieldK;
      }
      const wob = sat((.12 + transWob + pulseWob + hi * .65) * intro, 0, 1.2);
      const hov = sat(hi + (e > .85 && !i ? .28 : 0), 0, 1);
      return [mix(x, pin[0], e), mix(y, pin[1] - lift, e), i ? R * (1 - w(.55, 1, e)) : mix(R, rp, e), al, null, hov, wob];
    });
    /* 表單送出：這顆水滴掉進雲裡，接著再凝出一顆 */
    const q = (now - drop0) / 1000; if (q < 3.2 && m < 1.5) { const d = L[0], s = Math.max(0, q - .12); if (q < 1.7) { d[1] += H * .92 * s * s; d[3] = 1 - w(.75, 1.25, q); } else { const k = w(1.9, 3.1, q); d[2] *= .72 + .28 * k; d[3] = k; } }
    return L.reverse();
  }

  function drawBeads(m, T, L, intro, shade) {
    if (intro < .01 || reduce.matches) return;
    const skyAmt = m < CUT ? 1 : .48, U0 = unit(W, H, tall);
    let n = 0;
    for (let i = 0; i < beads.length; i++) {
      const b = beads[i];
      const driftX = (b.x + Math.sin(T * .22 + b.ph) * .018 - ptr.x * (.010 + .034 * b.z) + 2) % 1;
      const driftY = (b.y - T * b.sp - m * (.12 + .26 * b.z) - ptr.y * (.008 + .024 * b.z) + 40) % 1;
      const x = driftX * W, y = driftY * H, r = b.r * U0 * (m > CUT ? .82 : 1);
      const blur = Math.pow(b.z, 1.8) * (.022 * U0);
      /* 避開主水滴與文字閱讀區，畫面乾淨不搶戲 */
      let ok = 1;
      for (let j = 0; j < L.length; j++) {
        const d = L[j]; if (d[3] < .05 || d[2] < 2) continue;
        const dist = Math.hypot(x - d[0], y - d[1]);
        ok *= w(d[2] * 1.25 + r, d[2] * 2.05 + r + blur, dist);
      }
      const sx = (x / W - shade[0]) / Math.max(.15, shade[2] * .62), sy = ((1 - y / H) - shade[1]) / Math.max(.15, shade[3] * .62);
      ok *= .28 + .72 * w(.55, 1.25, Math.hypot(sx, sy));
      const edge = w(0, .08, Math.min(driftX, 1 - driftX)) * w(0, .10, Math.min(driftY, 1 - driftY));
      const al = ok * edge * intro * skyAmt * mix(.26, .46, 1 - b.z);
      if (al < .008) continue;
      bData.set([x, y, r, blur, al, b.z, b.ph, 1], n * 8);
      n++;
    }
    if (!n) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, bBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, bData, 0, n * 8);
    gl.useProgram(P.beads.p); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, SMALL.t);
    K.set(P.beads, { S: [W, H], T });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindVertexArray(bVao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.bindVertexArray(null); gl.disable(gl.BLEND);
  }

  const half = (a, b) => { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, a.fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, b.fb); gl.blitFramebuffer(0, 0, a.w, a.h, 0, 0, b.w, b.h, gl.COLOR_BUFFER_BIT, gl.LINEAR); };
  return {
    long: [1, 1, 1.5],
    size(a, b) { W = a; H = b; tall = a / b < .9; const k = Math.min(1, Math.sqrt((phone ? 1.5e6 : 2.1e6) / (a * b))), x = Math.round(a * k), y = Math.round(b * k); F.size(x, y); HALF.size(x >> 1, y >> 1); SMALL.size(x >> 2, y >> 2); },
    spot,
    pin() { const [rp, lift] = pinLift(); return [liveSpot[0], liveSpot[1] - lift, rp]; },
    list, pose,
    aim(i) { aimIdx = i; },
    pulse() { const t = performance.now(); if (t - puls > 320) puls = t; },
    fall() { drop0 = performance.now(); },
    draw(m, T) {
      const now = performance.now(); if (!tBorn) tBorn = tPrev = now;
      const dt = Math.min(.05, (now - tPrev) / 1000 || .016); tPrev = now;
      const intro = w(.12, 1.25, (now - tBorn) / 1000);
      const pk = 1 - Math.exp(-dt * 4.5);
      const bx = reduce.matches ? 0 : Math.sin(T * .31) * .14 * intro, by = reduce.matches ? 0 : Math.cos(T * .25) * .11 * intro;
      ptr.x += (ptr.tx * intro - ptr.x) * pk; ptr.y += (ptr.ty * intro - ptr.y) * pk;

      const c = pose(m, ptr.x + bx, ptr.y + by), wd = c.z ? 1 : 0, i = wd ? 5 : sat(m * 2, 0, 4), a = wd ? 5 : Math.min(3, Math.floor(i)), land = wd ? w(2.86, 3, m) : 0;
      liveSpot = projectPin(wd ? c : pose(3, ptr.x + bx, ptr.y + by));
      const cam = { eye: c.e, r: c.r, u: c.u, f: c.f, lens: c.lens };
      gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.disable(gl.DEPTH_TEST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, F.fb); gl.viewport(0, 0, F.w, F.h); K.set(P.sky, { ...cam, world: wd, T }); K.full(); clouds(c, a, wd ? 0 : i - a, T, wd);
      if (land > .002) {
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
        K.set(P.ring, { ...cam, pin: PIN, ring: [280 + 960 * land, land, T, land] });
        gl.bindVertexArray(K.empty); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.BLEND);
      }
      const x = (m - CUT) / (m < CUT ? .30 : .25), g = Math.abs(x) < 1 ? Math.pow(Math.cos(x * Math.PI / 2), .8) : 0; M.draw([F.w, F.h], [g, -x * 1.5, .93], K.empty);
      half(F, HALF); half(HALF, SMALL);      // 水滴裡的倒像用小張的，細節不會閃

      const L = list(m, now, dt, T, intro);
      const q = SHADE[tall ? 1 : 0], j = Math.round(m), sh = tall && j === 1 && wideTab() ? [.20, .82, .80, .30] : q[sat(j, 0, 3)];
      const B = [0, 1, 2, 3].map(n => L[n] ? [L[n][0], L[n][1], L[n][2], L[n][3]] : [0, 0, 0, 0]);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, F.t);
      K.set(P.copy, { d0: sh, S: [W, H], b0: B[0], b1: B[1], b2: B[2], b3: B[3], glow: intro, dim: Math.max(0, 1 - w(.18, .62, Math.abs(m - j))) * (j === 1 ? .96 : .88) }); K.full();

      drawBeads(m, T, L, intro, sh);
      /* 第四站新竹：繪製地表接觸點至懸浮水滴底部的垂直光絲 */
      if (land > .02) {
        const [rp, lift] = pinLift(), stemA = w(.25, .95, land) * .88;
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
        K.set(P.stem, { S: [W, H], stem: [liveSpot[0], liveSpot[1], liveSpot[1] - lift + rp * .88, Math.max(3, rp * .22)], stemA, T });
        gl.bindVertexArray(K.empty); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.BLEND);
      }
      const p = (now - puls) / 1000, maxHov = Math.max(...hv);
      const ripple = (p < 1.6 ? .045 + .11 * w(0, .12, p) * Math.exp(-p * 2.6) : .045) + maxHov * .022;
      D.draw(SMALL.t, [W, H], T, L, [.50, .60, .72], [.24, .36, .50], ripple, wd ? [1.02, .34] : [.94, .20]);
    }
  };
}
