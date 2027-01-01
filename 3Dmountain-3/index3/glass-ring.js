/* The phone's first scene (12-22): the round glass LOGO under water, 3D, alone in its own small transparent canvas. Own WebGL2, no three.js:
   one mesh (7,000 triangles, 78 KB with its map), one draw call, no render target. The fragment shader follows the eye's ray through the glass (in at the polished
   skin, mirrored by the side walls, out again) and reads the page's own water picture where the ray ends, so the glass shows the water that really lies
   behind it, above it and below it. Nothing is drawn while the scene is off the screen (sleep()).
   ?look={…} on the test page, LOGO.setLook({…}) and LOGO.pose(yaw, pitch, time) for look tests. */
const Q = new URLSearchParams(location.search), num = (k, d) => { const v = parseFloat(Q.get(k)); return Number.isFinite(v) ? v : d; };
const MESH = new URL("../versions/rise-smooth-20261215/prototypes/index1-5/assets/logo/lite/logo3d-tuned.1792904710368626100.glass.rgl", import.meta.url).href;
export const TUNE = {
  width: num("plW", .6),          // width of the ring, share of the screen's width
  y: num("plY", .43), yLow: .53,  // its middle, share of the screen's height; on a phone held sideways it stays below the bar
  box: [.92, 1.11],               // the canvas, in LOGO heights (the ring just fits, turned or not)
  far: 3.248,                     // the eye's distance, in LOGO heights
  maxPixels: 1.15e6, tiers: [[num("plDpr", 2.6), num("plSamples", 2)], [2, 2], [2, 1], [1.5, 1]],      // canvas pixels per CSS pixel, places per pixel; later ones for slow phones
  settle: 2.5, turns: 1, rise: .34, tip: .15,                     // the entrance: 1 - (1 + wt)e^(-wt), a heavy body in water; no overshoot
  rest: num("plRest", .1), sway: .15, swayTime: 14, nod: .022, nodTime: 9, bob: .008, bobTime: 7.5,
  drag: .62, dragTip: .16, calmFps: 30
};
/* the glass takes everything it shows from the water picture (2026-12-27): no studio lights, no white or black bands of its own.
   2027-01-01: glass in water, not in air (weaker bending and mirror); with depth the light takes the water's colour (tone), the glass sinks into it (sink) and lets the live water through (clear). Same readings of the picture as before. */
export const LOOK = {"ior": 1.52, "bevel": 0.028, "crown": 0.95, "wide": 1.6, "ripple": 0.035, "part": 0.03, "soft": 2.6, "sharp": 0.8, "round": 0.5, "top": 1.9, "boost": 1.1, "low": 1.0, "back": 0.7, "sun": 2.2, "sunSize": 46, "sunColor": "#eafaff", "tint": "#b4e2e8", "dense": 1.1, "blueA": "#6cc3f2", "blueB": "#2a78cf", "blueDense": 1.25, "leafGlow": 0.12, "inner": 0.8, "reflect": 0.9, "rim": 0.60, "rimPower": 3.2, "rimColor": "#dcf3f8", "gather": 0.12, "gatherColor": "#c3e6ee", "caustic": 0.7, "causticScale": 1.5, "floor": 0.62, "white": 0.99, "exposure": 1.25, "veil": 0.16, "ray": 0.7, "calm": 0.6, "deepColor": "#b5dcec", "calmest": 2.6, "milk": 0.05, "milkColor": "#d2eef3", "aqua": 0.25, "sink": 0.12, "clear": 0.16, "tone": 1};

/* ---------- the LOGO's file: RGL1 (quantised positions, octahedral normals, gzip) plus the map of the polished skin ----------
   The faces of the model are flat; the client's look rounds them towards the outline. The map (157x192) says for every place which way the outline lies
   (xy: 1 at the outline, 0 on the ridge between two outlines), how far it is (z, negative outside) and half the width of the stroke (w). */
async function loadMesh() {
  const r = await fetch(MESH); if (!r.ok) throw new Error("logo file " + r.status);
  const u8 = typeof DecompressionStream === "function" && r.body ? new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()) : (await import("../versions/rise-smooth-20261215/prototypes/index1-5/js/rise-gunzip.js")).gunzip(new Uint8Array(await r.arrayBuffer()));      // iOS before 16.4
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), jl = dv.getUint32(4, true), head = JSON.parse(new TextDecoder().decode(u8.subarray(8, 8 + jl))), base = 8 + jl;
  const at = (off, n) => { const o = new Uint16Array(n), a = u8.subarray(base + off, base + off + n), b = u8.subarray(base + off + n, base + off + 2 * n); for (let i = 0; i < n; i++) o[i] = a[i] | b[i] << 8; return o; };
  let V = 0, I = 0; const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const p of head.parts) { V += p.V; I += p.I; for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p.min[k]); hi[k] = Math.max(hi[k], p.max[k]); } }
  const s = 1 / (hi[1] - lo[1]), mid = lo.map((v, k) => (v + hi[k]) / 2), P = new Float32Array(V * 4), X = new Uint16Array(I); let v0 = 0, i0 = 0, leaf = [0, 1, 0, 1];
  for (const p of head.parts) {
    const D = at(p.pos, p.V * 3), C = at(p.idx, p.I), blue = /sail|leaf/i.test(p.name), prev = [0, 0, 0]; let hw = 0;
    if (blue) leaf = [(p.min[0] - mid[0]) * s, 1 / ((p.max[0] - p.min[0]) * s), (p.min[1] - mid[1]) * s, 1 / ((p.max[1] - p.min[1]) * s)];
    for (let v = 0; v < p.V; v++) {
      for (let k = 0; k < 3; k++) { const z = D[v * 3 + k]; prev[k] = prev[k] + (z >> 1 ^ -(z & 1)) & 65535; P[(v0 + v) * 4 + k] = (p.min[k] + prev[k] * (p.max[k] - p.min[k]) / 65535 - mid[k]) * s; }
      P[(v0 + v) * 4 + 3] = blue ? 1 : 0;
    }
    for (let i = 0; i < p.I; i++) X[i0 + i] = v0 + (C[i] === 0 ? hw++ : hw - C[i]);
    v0 += p.V; i0 += p.I;
  }
  const K = head.skin, F = new Float32Array(K.W * K.H * 4);
  for (let c = 0; c < 4; c++) { const D = at(K.off + c * K.W * K.H * 2, K.W * K.H), w = K.W, q = new Int32Array(D.length); for (let i = 0; i < D.length; i++) { const x = i % w, l = x ? q[i - 1] : 0, u = i >= w ? q[i - w] : 0, k = x && i >= w ? q[i - w - 1] : 0; q[i] = (D[i] >> 1 ^ -(D[i] & 1)) + l + u - k; F[i * 4 + c] = q[i] * K.scale[c]; } }
  return { P, X, V, I, leaf, skin: { F, W: K.W, H: K.H, meet: K.meet, box: [K.x, K.y, 1 / (K.W * K.cell), 1 / (K.H * K.cell)] }, half: (hi[2] - lo[2]) / 2 * s, aspect: (hi[0] - lo[0]) * s };
}
const VERT = `#version 300 es
layout(location=0) in vec4 aP; uniform mat3 uR; uniform vec4 uEye4; uniform vec3 uCam; out vec4 vP;
void main(){ vP=aP; vec3 w=uR*aP.xyz; float z=uCam.z-w.z; gl_Position=vec4((w.x)*uCam.x,(w.y+uEye4.w)*uCam.y,z*uCam.z-(uCam.z*uCam.z-1.),z); }`;
const FRAG = `#version 300 es
precision highp float; precision highp sampler2D;
in vec4 vP; out vec4 oC;
uniform sampler2D uPic, uFld; uniform mat3 uR; uniform vec4 uEye4, uBox, uFB, uLeaf; uniform vec2 uPx, uUnit, uMeet, uSize; uniform float uTime, uFade, uHalf, uWave; uniform int uN;
/*LOOK*/
#define uCut (uLeaf.x+1./uLeaf.y)
const vec3 L=vec3(-.147,.898,-.415);      // where the daylight comes from: high up, a little behind the ring, like the rays in the picture
vec4 fld(vec2 p){ return textureLod(uFld,(p-uFB.xy)*uFB.zw,0.); }
/* the polished skin on the front (s 1) or the back (s -1): a quarter round along the outline, a slight crown between */
vec3 skin(vec4 f,float s){ float a=length(f.xy), b=1.-clamp(f.z/min(k_bevel,max(f.w,.008)),0.,1.), k=1.-(1.-k_crown*a)*(1.-b); vec2 n=f.xy/max(a,1e-4)*min(k,.985); return vec3(n,s*sqrt(1.-dot(n,n))); }
vec3 solid(vec3 p,vec4 f){ float z=clamp((abs(p.z)-uHalf+.02)*50.,0.,1.); return vec3(f.xy/max(length(f.xy),1e-3)*sqrt(1.-z*z),p.z<0.?-z:z); }
vec2 off(vec3 d){ return d.xy/(abs(d.z)+.42); }
/* the sea itself, seen in direction d (world) from this place in the picture: overhead the bright moving surface, below the dark; colours part a little */
vec3 sea(vec3 d,vec2 uv,vec2 ov,float m){
  vec2 q=(off(d)-ov)*k_wide; float l=length(q), n=min(l*2.5,1.);
  q+=n*k_ripple*vec2(sin(d.y*21.+uTime*2.1+d.x*8.),sin(d.x*17.-uTime*1.7+d.y*9.)); vec2 o=vec2(q.x,-q.y)*uUnit, e=o*k_part; o+=uv; vec2 w=fwidth(o)*uSize; m=max(max(m,k_soft*smoothstep(0.,1.3,l)),min(log2(max(max(w.x,w.y),1.))+k_calm,k_calmest));      // squeezed places read a smaller copy: fine lines never flicker while it turns
  vec3 A=textureLod(uPic,o-e,m).rgb, B=textureLod(uPic,o+e,m).rgb, c=vec3(A.r,(A.g+B.g)*.5,B.b); c*=c; c*=mix(vec3(1.),vec3(.74,1.,1.06),k_aqua);
  float up=smoothstep(.0,.8,d.y), s=max(dot(d,L),0.);
  c*=1.+up*k_top*(1.+.35*uWave); float far=max(w.x,w.y), calm=1./(1.+far*far*.02); c+=c*c*k_boost*calm; c*=mix(vec3(1.),k_deepColor*k_low,smoothstep(.1,-.7,d.y))*mix(1.,k_back,smoothstep(-.2,.6,d.z));
  return c+k_sunColor*pow(s,k_sunSize)*k_sun*calm*(.7+.3*sin(d.x*31.+uTime*1.9)*sin(d.y*27.-uTime*1.4));
}
/* the same sea for the second path in the glass and for the mirror on the skin: one soft reading */
vec3 haze(vec3 d,vec2 uv,vec2 ov,float m){
  vec2 q=(off(d)-ov)*k_wide; vec3 c=textureLod(uPic,uv+vec2(q.x,-q.y)*uUnit,m).rgb; c*=c; c*=mix(vec3(1.),vec3(.74,1.,1.06),k_aqua); c*=1.+smoothstep(0.,.8,d.y)*k_top*(1.+.35*uWave); c+=c*c*k_boost;
  return c*mix(vec3(1.),k_deepColor*k_low,smoothstep(.1,-.7,d.y))*mix(1.,k_back,smoothstep(-.2,.6,d.z));
}
float web(vec2 q,float t){ vec2 p=mod(q*6.28318530718,6.28318530718)-250., i=p; float c=1.; for(int n=0;n<3;n++){ float a=t*(1.-3.5/float(n+1)); i=p+vec2(cos(a-i.x)+sin(a+i.y),sin(a-i.y)+cos(a+i.x)); c+=1./length(vec2(p.x/(sin(i.x+a)/.005),p.y/(cos(i.y+a)/.005))); } c/=3.; c=1.17-pow(c,1.4); return min(pow(abs(c),8.),2.); }
vec3 glass(vec3 P,float leaf,vec2 uv,float net){
  vec3 V=normalize(P-uEye4.xyz), Pw=uR*P; vec4 f=fld(P.xy); vec3 N0=solid(P,f);
  float face=smoothstep(.05,.6,abs(N0.z)); vec3 N=normalize(mix(N0,skin(f,N0.z<0.?-1.:1.),face)); float c=-dot(N,V); if(c<.05){ N=normalize(N-V*(.05-c)); c=max(-dot(N,V),.05); }
  float F0=(k_ior-1.)/(k_ior+1.); F0*=F0; float F=F0+(1.-F0)*pow(1.-c,5.); vec2 ov=off(uR*V);
  float up=clamp(dot(vec2(P.x-uLeaf.x,P.y-uLeaf.z)*uLeaf.yw,vec2(.7,.3)),0.,1.); vec3 blue=mix(k_blueA,k_blueB,up), ab=mix((1.-k_tint)*k_dense,-log(blue)*k_blueDense,leaf);
  /* in at the skin, across the glass, out at the other side; what cannot get out there is mirrored once more */
  vec3 t=refract(V,N,1./k_ior); float tz=max(((t.z>0.?uHalf:-uHalf)-P.z)/(abs(t.z)<2e-3?(t.z<0.?-2e-3:2e-3):t.z),0.), v=dot(t.xy,f.xy)/max(length(f.xy),1e-3), d0=max(f.z,0.), s=min((v>0.?d0:2.*f.w-d0)/max(abs(v),.05),tz);
  vec3 p=P+t*s; vec4 h=fld(p.xy); float wall=smoothstep(0.,.02,tz-s); vec3 n=normalize(mix(skin(h,t.z>0.?1.:-1.),vec3(h.xy/max(length(h.xy),1e-3),0.),wall*(1.-face*k_round))); float dn=dot(t,n); if(dn<.03){ n=normalize(n+t*(.03-dn)); dn=max(dot(t,n),.03); }
  vec3 o=refract(t,-n,k_ior), g=vec3(0.); float w=0.; if(dot(o,o)>0.)w=(1.-(F0+(1.-F0)*pow(1.-clamp(dot(o,n),0.,1.),5.)))*smoothstep(0.,.35,dot(o,n)); vec3 thr=exp(-ab*(s+.06));
  vec3 r2=reflect(t,n); g+=w*sea(uR*o,uv,ov,mix(3.5,k_sharp,face)); g+=(1.-w)*haze(uR*r2,uv,ov,3.)*exp(-ab*.08)*k_inner; g*=thr;
  float jn=min(length(P.xy-vec2(uCut,uMeet.x)),length(P.xy-vec2(uCut,uMeet.y))); vec3 j=textureLod(uPic,uv,2.).rgb; g=mix(j*j*1.3*mix(vec3(1.),blue,leaf),g,smoothstep(.012,.05,jn));
  g+=blue*blue*k_leafGlow*leaf*(.4+.6*c)+k_milkColor*k_milk*(1.-leaf)*smoothstep(0.,.05,f.w)*(.35+.65*smoothstep(-.5,.45,Pw.y))*(.6+.4*c);
  vec3 Nw=uR*N, rd=uR*reflect(V,N), r=(haze(rd,uv,ov,mix(3.5,3.,face))+k_sunColor*pow(max(dot(rd,L),0.),k_sunSize)*k_sun*.7)*k_reflect, col=g*(1.-F)+r*F;
  /* daylight: a thin line on the edges that look up, light gathered at the far side of the glass, the moving net of the surface */
  vec2 e=normalize((uR*vec3(f.xy,0.)).xy+1e-4); float rim=pow(1.-c,k_rimPower), low=smoothstep(.95,.1,f.z/max(f.w,.01))*pow(max(dot(e,vec2(.2,-.98)),0.),1.5);
  col+=mix(k_rimColor,blue*1.3+.1,leaf*.5)*rim*k_rim*(.25+.75*smoothstep(-.3,.8,Nw.y));
  col+=mix(k_gatherColor,blue*1.2+.06,leaf*.8)*low*k_gather*(.55+1.1*net+.35*uWave)*face;
  col+=mix(vec3(.75,.95,1.),blue*1.4+.12,leaf*.7)*net*k_caustic*(.3+.7*clamp(Nw.y+.45,0.,1.))*smoothstep(-.6,.35,Pw.y)*(1.+.8*uWave);
  col*=mix(k_floor,1.,smoothstep(-.6,.4,Pw.y))*k_exposure;
  return mix(col,k_white-(k_white-.55)*exp(-(col-.55)/(k_white-.55)),step(.55,col));
}
void main(){
  vec2 uv=uBox.xy+vec2(gl_FragCoord.x*uPx.x,1.-gl_FragCoord.y*uPx.y)*uBox.zw;
  vec3 dp=(dFdx(vP.xyz)+dFdy(vP.xyz))*.25*float(uN-1), Pw=uR*vP.xyz, col=vec3(0.); float net=web((Pw.xy-Pw.z*vec2(.5,-.7))*k_causticScale,uTime*.6); for(int k=0;k<uN;k++)col+=glass(vP.xyz+(k==0?dp:-dp),vP.w,uv,net); col/=float(uN);
  /* water between the eye and the glass (more of it further down), and the rays that pass in front */
  vec3 w0=textureLod(uPic,uv,5.).rgb, w1=textureLod(uPic,uv,1.5).rgb; w0*=w0; float deep=smoothstep(.5,-.5,Pw.y); col*=mix(vec3(1.),sqrt(w0/max(w0.b,1e-3)),k_tone*deep); col=mix(col,w0,clamp(k_veil*(1.-1.1*Pw.y)+k_sink*deep,0.,.9)); col+=max(w1*w1-w0,0.)*k_ray*(1.+.6*uWave);
  oC=vec4(sqrt(max(col,0.)),1.)*uFade*(1.-k_clear*(.45+.55*deep));
}`;
/* every number or colour of LOOK is one uniform, k_name */
const KEYS = Object.entries(LOOK).map(([k, v]) => `uniform ${typeof v === "number" ? "float" : "vec3"} k_${k};`).join(" ");

/* the water around the glass, worked out once while loading (a small picture, no work per frame): the soft shade that falls away from the daylight under the ring,
   and the water next to it that it lights. Sizes in LOGO heights from its middle: left, top, width, height */
export const AURA = { box: [-.95, -.72, 1.9, 2.1], w: 152, h: 168, slant: .16, reach: 1.05, shade: .17, shadeColor: [13, 33, 58], light: .26, lightColor: [120, 205, 232] };
function aura(cv, K) {
  const { w, h, box: B } = AURA, F = K.F, m = new Float32Array(w * h), [kx, ky, sx, sy] = K.box;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = B[0] + (x + .5) / w * B[2], Y = -(B[1] + (y + .5) / h * B[3]), u = (X - kx) * sx, v = (Y - ky) * sy; if (u <= 0 || v <= 0 || u >= 1 || v >= 1) continue; const z = F[(Math.floor(v * K.H) * K.W + Math.floor(u * K.W)) * 4 + 2]; m[y * w + x] = Math.min(1, Math.max(0, z / .012 + .5)); }
  const blur = (a, r) => { let s = a; for (let n = 0; n < 3; n++) for (const [d, len, o, cnt] of [[1, w, w, h], [w, h, 1, w]]) { const q = new Float32Array(w * h); for (let j = 0; j < cnt; j++) { let t = 0; const b = j * o, at = i => i < 0 || i >= len ? 0 : s[b + i * d]; for (let i = -r; i <= r; i++) t += at(i); for (let i = 0; i < len; i++) { q[b + i * d] = t / (2 * r + 1); t += at(i + r + 1) - at(i - r); } } s = q; } return s; };
  const soft = blur(m, 2), wide = blur(m, 6), S = new Float32Array(w * h), n = 60;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let t = 0; for (let k = 1; k <= n; k++) { const f = k / n * AURA.reach, yy = y - f / B[3] * h, xx = x - f * AURA.slant / B[2] * w; if (yy < 0) break; const i = Math.floor(yy) * w + Math.min(w - 1, Math.max(0, Math.round(xx))); t += soft[i] * Math.pow(1 - k / n, 1.6); } S[y * w + x] = t / n * 5; }
  const D = blur(S, 1); cv.width = w; cv.height = h; const c = cv.getContext("2d"), I = c.createImageData(w, h), d = I.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, e = Math.min(1, x / 14, (w - 1 - x) / 14, y / 14, (h - 1 - y) / 22), a = AURA.shade * (1 - Math.exp(-D[i])) * e, b = AURA.light * Math.min(1, wide[i] * 1.5) * e * (1 - .45 * y / h), o = a + b - a * b, j = i * 4; if (o < 1e-3) continue;
    for (let q = 0; q < 3; q++) d[j + q] = (AURA.shadeColor[q] * a * (1 - b) + AURA.lightColor[q] * b) / o; d[j + 3] = o * 255 + (Math.sin(x * 12.99 + y * 78.23) * 43758.5 % 1 + 1) % 1; }
  c.putImageData(I, 0, 0);
}

const loading = loadMesh(); loading.catch(() => { });      // starts with the module, beside the picture
const lin = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => Math.pow(v / 255, 2)); };
const ease = (w, t) => t <= 0 ? 0 : 1 - (1 + w * t) * Math.exp(-w * t);

export async function createPhoneLogo({ parent, picture, svgUrl, reduced = false, small = false, look = {}, before = null } = {}) {
  const wrap = document.createElement("div"), canvas = document.createElement("canvas"); wrap.setAttribute("aria-hidden", "true"); canvas.id = "pp-logo";
  wrap.style.cssText = "position:fixed;z-index:1;pointer-events:none;will-change:transform"; canvas.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;display:block"; const back = document.createElement("canvas"); wrap.append(back, canvas);
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, depth: true, stencil: false, premultipliedAlpha: true }); if (!gl) throw new Error("no WebGL2");
  let L = { ...LOOK, ...look }, wave = 0, G = null, lost = false, raf = 0, held = null, told = null, seen = "";
  if (picture.complete && !picture.naturalWidth) throw new Error("no water picture");
  const mesh = await loading, skin = mesh.skin;
  before ? parent.insertBefore(wrap, before) : parent.append(wrap);
  const S = { on: false, t: 0, last: 0, tick: 0, frames: 0, w: 0, h: 0, cw: 0, ch: 0, x: 0, y: 0, unit: 0, shown: false, tier: 0, dpr: 0, median: 0, triangles: mesh.I / 3 };
  const finger = { on: false, x: 0, y: 0, to: [0, 0], at: [0, 0], v: [0, 0] };

  function build() {
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const p = gl.createProgram(), v = sh(gl.VERTEX_SHADER, VERT), f = sh(gl.FRAGMENT_SHADER, FRAG.replace("/*LOOK*/", KEYS)); gl.attachShader(p, v); gl.attachShader(p, f); gl.linkProgram(p);
    const buf = (target, data) => { const b = gl.createBuffer(); gl.bindBuffer(target, b); gl.bufferData(target, data, gl.STATIC_DRAW); return b; };
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    buf(gl.ARRAY_BUFFER, mesh.P); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); buf(gl.ELEMENT_ARRAY_BUFFER, mesh.X);
    const tex = (unit, wrapMode, min) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrapMode); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrapMode); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); };
    /* the picture at 768 px width is as sharp as bent glass can show it: 6.8 MB with its smaller copies instead of 15.8 */
    const c = document.createElement("canvas"); c.width = Math.min(768, picture.naturalWidth); c.height = Math.round(c.width * picture.naturalHeight / picture.naturalWidth); c.getContext("2d").drawImage(picture, 0, 0, c.width, c.height);
    tex(0, gl.MIRRORED_REPEAT, gl.LINEAR_MIPMAP_LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); S.pw = c.width; S.ph = c.height; c.width = c.height = 0;
    tex(1, gl.CLAMP_TO_EDGE, gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, skin.W, skin.H, 0, gl.RGBA, gl.FLOAT, skin.F);
    G = { p, f, v, u: null };
  }
  function ready() {      // the program is asked for its state only when it is about to be used: compiling runs beside the page
    if (G.u) return true; const x = gl.getExtension("KHR_parallel_shader_compile"); if (x && !gl.getProgramParameter(G.p, x.COMPLETION_STATUS_KHR)) return false;
    if (!gl.getProgramParameter(G.p, gl.LINK_STATUS)) { S.error = gl.getShaderInfoLog(G.f) || gl.getProgramInfoLog(G.p) || "link"; S.on = false; if (!gl.isContextLost()) console.warn("phone logo: shader", S.error); return false; }
    G.u = {}; const n = gl.getProgramParameter(G.p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(G.p, i); G.u[a.name] = gl.getUniformLocation(G.p, a.name); }
    gl.useProgram(G.p); gl.uniform1i(G.u.uPic, 0); gl.uniform1i(G.u.uFld, 1); gl.uniform4fv(G.u.uFB, skin.box); gl.uniform4fv(G.u.uLeaf, mesh.leaf); gl.uniform2fv(G.u.uMeet, skin.meet); gl.uniform2f(G.u.uSize, S.pw, S.ph); gl.uniform1f(G.u.uHalf, mesh.half); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.clearColor(0, 0, 0, 0); material(); return true;
  }
  function material() {
    if (!G || !G.u) return; for (const k in LOOK) typeof L[k] === "number" ? gl.uniform1f(G.u["k_" + k], L[k]) : gl.uniform3fv(G.u["k_" + k], lin(L[k]));
  }
  function layout() {
    const W = innerWidth, H = innerHeight, low = W > H && H < 520, unit = Math.min(W * TUNE.width, H * (low ? .34 : .4)) / Math.min(1, mesh.aspect); S.w = W; S.h = H; S.unit = unit; S.cw = Math.round(unit * TUNE.box[0]); S.ch = Math.round(unit * TUNE.box[1]); S.x = Math.round(W / 2 - S.cw / 2); S.y = Math.round(H * (low ? TUNE.yLow : TUNE.y) - S.ch / 2); held = null;
    wrap.style.left = S.x + "px"; wrap.style.top = S.y + "px"; wrap.style.width = S.cw + "px"; wrap.style.height = S.ch + "px"; { const k = unit, w = AURA.box[2] * k, h = AURA.box[3] * k, x = S.cw / 2 + AURA.box[0] * k, y = S.ch / 2 + AURA.box[1] * k; back.style.cssText = `position:absolute;display:block;left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${w.toFixed(1)}px;height:${h.toFixed(1)}px;transform-origin:${(S.cw / 2 - x).toFixed(1)}px ${(S.ch / 2 - y).toFixed(1)}px;` + (S.dim || "opacity:0"); } size();
  }
  function size() {
    S.dpr = Math.min(devicePixelRatio || 1, TUNE.tiers[S.tier][0], Math.sqrt(TUNE.maxPixels / (S.cw * S.ch))); const w = Math.round(S.cw * S.dpr), h = Math.round(S.ch * S.dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  }
  /* which part of the picture lies behind the canvas. Everything is read from the inline styles that phone-pics.js writes, so no layout is asked for: the picture's box in px
     (or object-fit cover over the whole screen, moved by dolly()), its zoom about its own origin, and where the page has moved the canvas */
  const mark = () => canvas.style.transform + "|" + picture.style.transform + "|" + picture.style.cssText.length;
  function place(rise) {
    const key = mark(); if (key !== seen || !held) {
      seen = key; const W = innerWidth, H = innerHeight, ps = picture.style, px = v => /^-?[\d.]+px$/.test(v) ? parseFloat(v) : NaN, own = px(ps.width) > 0 && px(ps.height) > 0;
      const read = (s, full) => { const t = /translate3d\([^,]+,\s*(-?[\d.]+)(px|vh|%)/.exec(s), k = /scale\((-?[\d.]+)/.exec(s); return { x: 0, y: t ? +t[1] * (t[2] === "px" ? 1 : t[2] === "vh" ? H / 100 : full / 100) : 0, k: k ? +k[1] : 1 }; };
      const el = own ? [px(ps.left) || 0, px(ps.top) || 0, px(ps.width), px(ps.height)] : [0, 0, W, H], pw = picture.naturalWidth || 1, ph = picture.naturalHeight || 1, c = Math.max(el[2] / pw, el[3] / ph), w = pw * c, h = ph * c;
      const o = (ps.transformOrigin || "50% 50%").split(" ").map((v, i) => /%$/.test(v) ? parseFloat(v) / 100 * el[2 + i] : parseFloat(v) || 0), far = !own && told, d = far ? { x: told.x || 0, y: told.y || 0, k: told.scale || 1 } : read(ps.transform, el[3]);
      held = { a: read(canvas.style.transform, S.ch), d, ox: far ? (told.ox ?? .5) * W : el[0] + o[0], oy: far ? (told.oy ?? .5) * H : el[1] + o[1], x: el[0] + (el[2] - w) / 2, y: el[1] + (el[3] - h) / 2, w, h };
    }
    const { a, d, ox, oy, x, y, w, h } = held, cw = S.cw * a.k, ch = S.ch * a.k, l = S.x + (S.cw - cw) / 2, t = S.y + rise + a.y + (S.ch - ch) / 2;
    S.view = [((l - d.x - ox) / d.k + ox - x) / w, ((t - d.y - oy) / d.k + oy - y) / h, cw / d.k / w, ch / d.k / h]; gl.uniform4fv(G.u.uBox, S.view); gl.uniform2f(G.u.uUnit, S.unit * a.k / d.k / w, S.unit * a.k / d.k / h);
  }
  function render(yaw, pitch, bob, rise, fade, time) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(pitch), sx = Math.sin(pitch), R = [cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy], D = TUNE.far, u = G.u;   // columns; Rx(pitch) Ry(yaw)
    gl.viewport(0, 0, canvas.width, canvas.height); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniformMatrix3fv(u.uR, false, R);
    gl.uniform4f(u.uEye4, R[2] * D - R[1] * bob, R[5] * D - R[4] * bob, R[8] * D - R[7] * bob, bob); gl.uniform3f(u.uCam, 2 * D / TUNE.box[0], 2 * D / TUNE.box[1], D); gl.uniform2f(u.uPx, 1 / canvas.width, 1 / canvas.height); gl.uniform1f(u.uTime, time); gl.uniform1f(u.uWave, wave); gl.uniform1f(u.uFade, fade); gl.uniform1i(u.uN, TUNE.tiers[S.tier][1]); place(rise);
    gl.drawElements(gl.TRIANGLES, mesh.I, gl.UNSIGNED_SHORT, 0); S.frames++;
  }
  /* too slow in the first second: fewer canvas pixels, then a simpler glass; if a step does not help, the limit is not ours (low-power mode, a busy page) and the sharp size comes back */
  const gaps = []; let was = 0, judged = false;
  function judge(gap) {
    if (judged || gap > 250) return; gaps.push(gap); if (gaps.length < 24) return; const m = gaps.splice(0).sort((a, b) => a - b)[12]; S.median = m;
    if (was && m > was * .85) { S.tier = 0; judged = true; size(); return; } if (m < 24 || S.tier === TUNE.tiers.length - 1) { judged = true; return; } was = m; S.tier++; size();
  }
  function draw(now) {
    raf = S.on ? requestAnimationFrame(draw) : 0; if (lost || !G || !ready()) return;
    const gap = S.tick ? now - S.tick : 0; S.tick = now; const still = S.t > 4.2 && !finger.on && seen === mark() && Math.abs(finger.at[0]) + Math.abs(finger.at[1]) < .004;
    if (still && now - S.last < 1000 / TUNE.calmFps - 4) return; if (gap && S.t < 4) judge(gap);
    const dt = S.last ? Math.min(.1, Math.max(0, (now - S.last) / 1000)) : 0; S.last = now; S.t += dt;
    for (let i = 0; i < 2; i++) { const w = finger.on ? 9 : 3.2, x = finger.at[i] - finger.to[i], k = (finger.v[i] + w * x) * dt, e = Math.exp(-w * dt); finger.v[i] = (finger.v[i] - w * k) * e; finger.at[i] = finger.to[i] + (x + k) * e; }
    const t = reduced ? 99 : S.t, r = reduced ? 0 : 1 - ease(TUNE.settle, t), live = reduced ? 0 : ease(.9, t), T = TUNE, sin = (p, o) => Math.sin(t * 2 * Math.PI / p + o), rise = r * T.rise * S.unit;
    if (S.rise !== rise) { S.rise = rise; wrap.style.transform = `translate3d(0,${rise.toFixed(2)}px,0)`; }
    S.yaw = -r * T.turns * 2 * Math.PI + T.rest * (1 - r) + live * T.sway * sin(T.swayTime, 0) + finger.at[0];
    const fd = Math.min(1, Math.max(0, (1 - r - .55) / .45)); if (fd !== S.fade) { S.fade = fd; back.style.opacity = (fd * (S.keep ?? 1)).toFixed(3); }
    render(S.yaw, r * T.tip + live * T.nod * sin(T.nodTime, 1) + finger.at[1], live * T.bob * sin(T.bobTime, 0), rise, Math.min(1, t / .45), S.t); S.shown = true;
    if (reduced) { cancelAnimationFrame(raf); raf = 0; }
  }
  const start = () => { if (S.on && !raf && !lost) raf = requestAnimationFrame(draw); };
  /* the ring follows the finger a little and swings back slowly */
  const touch = e => { const p = e.touches && e.touches[0]; if (!S.on || reduced || !p || e.touches.length > 1) { if (finger.on) { finger.on = false; finger.to = [0, 0]; } return; } if (!finger.on) { finger.on = true; finger.x = p.clientX - finger.at[0] / T0 * innerWidth; finger.y = p.clientY; } const lim = v => v / Math.sqrt(1 + v * v); finger.to = [lim((p.clientX - finger.x) / innerWidth * 1.4) * TUNE.drag, lim((p.clientY - finger.y) / innerHeight * 1.6) * TUNE.dragTip]; }, T0 = TUNE.drag * 1.4;
  const end = () => { finger.on = false; finger.to = [0, 0]; }, resize = () => { if (Math.abs(innerWidth - S.w) > 2 || Math.abs(innerHeight - S.h) > 130) layout(); start(); };
  const opt = { passive: true }; for (const n of ["touchstart", "touchmove"]) addEventListener(n, touch, opt); for (const n of ["touchend", "touchcancel"]) addEventListener(n, end, opt); addEventListener("resize", resize);
  canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); lost = true; G = null; }); canvas.addEventListener("webglcontextrestored", () => { lost = false; try { build(); start(); } catch (error) { lost = true; } });
  aura(back, skin); layout(); build();
  return {
    canvas, back, state: S, get fade() { return S.fade || 0; }, tune: TUNE, gl,
    wake(fresh = false) { if (fresh) { S.t = 0; finger.at = [0, 0]; finger.v = [0, 0]; } if (!S.on) { S.on = true; S.last = S.tick = 0; } start(); },
    sleep() { S.on = false; cancelAnimationFrame(raf); raf = 0; end(); },
    dolly(d) { told = d ? { ...(told || {}), ...d } : null; held = null; start(); },
    setWave(v) { wave = v; }, keep(v) { S.keep = v; back.style.opacity = ((S.fade || 0) * v).toFixed(3); }, layout, setLook(o) { L = { ...L, ...o }; if (G && G.u) material(); }, get look() { return { ...L }; },
    pose(yaw, pitch = 0, time = 5) { S.on = false; cancelAnimationFrame(raf); raf = 0; wrap.style.transform = "none"; S.rise = 0; back.style.opacity = 1; if (G && ready()) render(yaw, pitch, 0, 0, 1, time); },
    dispose() { S.on = false; cancelAnimationFrame(raf); raf = 0; for (const n of ["touchstart", "touchmove"]) removeEventListener(n, touch); for (const n of ["touchend", "touchcancel"]) removeEventListener(n, end); removeEventListener("resize", resize); lost = true; gl.getExtension("WEBGL_lose_context")?.loseContext(); wrap.remove(); }
  };
}
