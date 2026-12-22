/* The phone's first scene (12-22): the round glass LOGO under water, 3D, alone in its own small transparent canvas. Own WebGL2, no three.js:
   one mesh (7,000 triangles, 78 KB with its map), one draw call, no render target. The fragment shader follows the eye's ray through the glass (in at the polished
   skin, mirrored by the side walls, out again) and reads the page's own water picture where the ray ends, so the glass shows the water that really lies
   behind it, above it and below it. Nothing is drawn while the scene is off the screen (sleep()).
   ?look={…} on the test page, LOGO.setLook({…}) and LOGO.pose(yaw, pitch, time) for look tests. */
const Q = new URLSearchParams(location.search), num = (k, d) => { const v = parseFloat(Q.get(k)); return Number.isFinite(v) ? v : d; };
const MESH = new URL("../index1-5/assets/logo/lite/logo3d-tuned.1792904710368626100.glass.rgl", import.meta.url).href;
export const TUNE = {
  width: num("plW", .6),          // width of the ring, share of the screen's width
  y: num("plY", .43), yLow: .53,  // its middle, share of the screen's height; on a phone held sideways it stays below the bar
  box: [.92, 1.11],               // the canvas, in LOGO heights (the ring just fits, turned or not)
  far: 3.248,                     // the eye's distance, in LOGO heights
  maxPixels: 1.15e6, tiers: [[num("plDpr", 3), num("plSamples", 2)], [2, 2], [2, 1], [1.5, 1]],      // canvas pixels per CSS pixel, places per pixel; later ones for slow phones
  settle: 2.5, turns: 1, rise: .34, tip: .15,                     // the entrance: 1 - (1 + wt)e^(-wt), a heavy body in water; no overshoot
  rest: num("plRest", .1), sway: .15, swayTime: 14, nod: .022, nodTime: 9, bob: .008, bobTime: 7.5,
  drag: .62, dragTip: .16, calmFps: 30
};
/* the glass: the client's LOGO (index1-5-canyon-forest 11-17, the picture sent on 12-22) under water: broad dark and white bands, polished edges, a periwinkle leaf.
   ?plTrace=1 = the ray followed through the ring (finer lines, further from the client's picture, dearer) */
export const LOOK = {
  lens: 1, ior: 2.1, bevel: .028, crown: .88, chisel: 0, lod: 2.8, deep: 2, dispersion: .035, boost: .5, contrast: 1.3, neutral: .15, soft: 5.4, top: 1.02, specular: .9, reflect: .5,
  attenuationColor: "#7daad4", attenuation: .4, brandBlueColor: "#93a9ff", brandBlueDeep: "#5875ee", brandBlueAbsorb: .5, leafGlow: .3,
  strip: .8, sun: 6, rimStrength: .45, rimPower: 4.65, rimColor: "#c2daeb", caustic: .16, causticScale: 1.5, causticSpeed: .26,
  dark: .12, veil: .09, ray: .5, exposure: 1,
  /* the light it stands in. band: navy below the first, white above the second, less light towards the sides, share of the real water; cloud: distance, width, strength, light of the side walls;
     light: navy, blue, white of the ring, then of the leaf */
  band: [-.44, -.22, .9, .3], cloud: [.4, .15, 1, .4], light: ["#142e55", "#6f98dc", "#f3f6ff", "#1a3474", "#6484f2", "#9cb5ff"]
};

const TRACE = { lens: 0, bevel: .07, crown: .55, chisel: 0, lod: 0, deep: 1, boost: 1, contrast: .8, neutral: .3, top: .93, reflect: 1.4, attenuation: .8, brandBlueColor: "#7193f8", brandBlueDeep: "#305cd2", brandBlueAbsorb: 2.6, leafGlow: 0, strip: 2, sun: 9, rimStrength: .3, caustic: .35, dark: .4 };

/* ---------- the LOGO's file: RGL1 (quantised positions, octahedral normals, gzip) plus the map of the polished skin ----------
   The faces of the model are flat; the client's look rounds them towards the outline. The map (157x192) says for every place which way the outline lies
   (xy: 1 at the outline, 0 on the ridge between two outlines), how far it is (z, negative outside) and half the width of the stroke (w). */
async function loadMesh() {
  const r = await fetch(MESH); if (!r.ok) throw new Error("logo file " + r.status);
  const u8 = typeof DecompressionStream === "function" && r.body ? new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()) : (await import("../index1-5/js/rise-gunzip.js")).gunzip(new Uint8Array(await r.arrayBuffer()));      // iOS before 16.4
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
uniform sampler2D uPic, uFld; uniform mat3 uR; uniform vec4 uEye4, uBox, uFB, uLeaf; uniform vec2 uPx, uUnit; uniform float uTime, uFade, uHalf;
uniform int uN; uniform vec2 uMeet; uniform vec4 uG0, uG1, uG2, uG3, uG4, uG5, uG6; uniform vec3 uTint, uBlueA, uBlueB, uRim, uE[6]; uniform vec4 uS0, uS1;
#define uIor uG0.x
#define uBevel uG0.y
#define uCrown uG0.z
#define uDeep uG0.w
#define uDisp uG1.x
#define uBoost uG1.y
#define uSpec uG1.z
#define uRefl uG1.w
#define uAtt uG2.x
#define uBlueAbs uG2.y
#define uStrip uG2.z
#define uSun uG2.w
#define uRimS uG3.x
#define uRimP uG3.y
#define uCau uG3.z
#define uCauS uG3.w
#define uDark uG4.x
#define uVeil uG4.y
#define uRay uG4.z
#define uExpo uG4.w
#define uCon uG5.x
#define uSoft uG5.y
#define uTop uG5.z
#define uNeu uG5.w
#define uChi uG6.y
#define uLod uG6.z
#define uGlo uG6.w
#define uCut (uLeaf.x+1./uLeaf.y)
vec4 fld(vec2 p){ return textureLod(uFld,(p-uFB.xy)*uFB.zw,0.); }
/* the polished skin on the front (s 1) or the back (s -1): a quarter round along the outline, a slight crown between */
vec3 skin(vec4 f,float s,float r){ float a=length(f.xy), b=1.-clamp(f.z/min(uBevel,max(f.w,.008)),0.,1.), k=(1.-(1.-max(uCrown*a,uChi*smoothstep(0.,.3,a)))*(1.-b))*r; vec2 n=f.xy/max(a,1e-4)*min(k,.985); return vec3(n,s*sqrt(1.-dot(n,n))); }
/* the solid itself: flat faces, walls straight up from the outline and a round edge of .02 between them; from the place alone, so no triangle can be seen in the glass */
vec3 solid(vec3 p,vec4 f){ float z=clamp((abs(p.z)-uHalf+.02)*50.,0.,1.); return vec3(f.xy/max(length(f.xy),1e-3)*sqrt(1.-z*z),p.z<0.?-z:z); }
/* a tall soft window in the direction c */
float pane(vec3 d,vec3 c,vec2 s,float e){ vec3 x=normalize(vec3(c.z,0.,-c.x)); float f=dot(d,c); vec2 q=abs(vec2(dot(d,x),dot(d,cross(c,x))))/max(f,.02)-s; return (1.-smoothstep(-e,e,q.x))*(1.-smoothstep(-e*6.,e*6.,q.y))*smoothstep(0.,.2,f); }
vec2 off(vec3 d){ return d.xy*2./(1.+abs(d.z)); }
/* the water in direction d, seen from this place in the picture; the more a ray is bent, the softer it reads, and the colours part a little */
vec3 look(vec3 d,vec2 uv,vec2 ov,float m){
  vec2 b=(off(uR*d)-ov)*uDeep, q=b*uUnit; q.y=-q.y; float l=max(uSoft*smoothstep(.04,.8,length(b)),max(m,uLod)); vec2 e=q*uDisp; q+=uv;
  vec3 A=textureLod(uPic,q-e,l).rgb, B=textureLod(uPic,q+e,l).rgb, c=vec3(A.r,(A.g+B.g)*.5,B.b); c*=c; c=mix(c,vec3(dot(c,vec3(.25,.55,.2))),uNeu); c*=pow(max(dot(c,vec3(.25,.5,.25)),.003)*4.5,uCon); return (c+c*c*uBoost)*mix(vec3(1.),vec3(.8,.97,1.07),min(length(b)*2.,1.));
}
float web(vec2 q,float t){ vec2 p=mod(q*6.28318530718,6.28318530718)-250., i=p; float c=1.; for(int n=0;n<3;n++){ float a=t*(1.-3.5/float(n+1)); i=p+vec2(cos(a-i.x)+sin(a+i.y),sin(a-i.y)+cos(a+i.x)); c+=1./length(vec2(p.x/(sin(i.x+a)/.005),p.y/(cos(i.y+a)/.005))); } c/=3.; c=1.17-pow(c,1.4); return min(pow(abs(c),8.),2.); }
vec3 glass(vec3 P,float leaf,vec2 uv,float net){
  vec3 V=normalize(P-uEye4.xyz); vec4 f=fld(P.xy); vec3 N0=solid(P,f);
  float face=smoothstep(.1,.55,abs(N0.z)); vec3 N=normalize(mix(N0,skin(f,N0.z<0.?-1.:1.,1.),face)); float c=-dot(N,V); if(c<.05){ N=normalize(N-V*(.05-c)); c=max(-dot(N,V),.05); }
  float F0=(uIor-1.)/(uIor+1.); F0*=F0; float F=F0+(1.-F0)*pow(1.-c,5.); vec2 ov=off(uR*V);
  float up=clamp(dot(vec2(P.x-uLeaf.x,P.y-uLeaf.z)*uLeaf.yw,vec2(.7,.3)),0.,1.); vec3 blue=mix(uBlueA,uBlueB,up), ab=mix((1.-uTint)*uAtt*6.,-log(blue)*uBlueAbs,leaf), thr=mix(vec3(1.),pow(blue,vec3(.95)),leaf), g=vec3(0.);
  /* the ray in the glass: at every surface a part goes out into the water, the rest is mirrored and goes on */
  vec3 p=P, t=refract(V,N,1./uIor); vec4 h=f; float m=3.*(1.-face);
#if LENS
  /* one bend, and the light the client's LOGO stands in, by the direction the ray leaves: the deep below (navy), a light edge, a soft dark cloud, the bright surface above;
     a part of the real water stays in it */
  { vec2 b=(off(uR*t)-ov)*uDeep; float y=b.y-uS0.z*b.x*b.x, q=(length(b)-uS1.x)/uS1.y, l=mix(uS1.w+.45*b.y,smoothstep(uS0.x,uS0.y,y)*(1.-uS1.z*exp(-q*q)*smoothstep(-.12,.08,b.x)*smoothstep(.2,-.06,b.y)),face), v=smoothstep(0.,.35,b.y)*smoothstep(.95,.5,b.y)*l*face;
    vec3 s=mix(mix(mix(uE[0],uE[3],leaf),mix(uE[1],uE[4],leaf),smoothstep(0.,.55,l)),mix(uE[2],uE[5],leaf)*(1.+uGlo),smoothstep(.45,1.,l)), w=look(t,uv,ov,mix(4.7,0.,face)); s*=mix(vec3(1.),vec3(.62,.73,1.),v*uSpec);
    g=(s*(1.-.45*uS0.w)+w*mix(vec3(1.),blue*1.25,leaf)*uS0.w)*(1.-F0); }
#else
  for(int i=0;i<4;i++){
    /* the way to the side wall: a first guess across the stroke (the map knows its width), then the real distance, never beyond the face; it stays on the face when the wall lies behind it */
    float tz=max(((t.z>0.?uHalf:-uHalf)-p.z)/(abs(t.z)<2e-3?(t.z<0.?-2e-3:2e-3):t.z),0.), v=dot(t.xy,h.xy)/max(length(h.xy),1e-3), d0=max(h.z,0.), s=min((v>0.?d0:2.*h.w-d0)/max(abs(v),.05),tz);
    for(int k=0;k<6;k++){ h=fld(p.xy+t.xy*s); float q=clamp(s+h.z/max(dot(t.xy,h.xy)/max(length(h.xy),.3),.2),.001,max(tz,.001)), e=abs(q-s); s=q; if(e<.0008)break; }
    bool wall=s<tz-2e-4; float sx=(uCut-p.x)/(abs(t.x)<1e-3?1e-3:t.x); bool cut=abs(uCut-p.x)>.003&&sx>0.&&sx<=s&&p.y+t.y*sx>.045; if(cut)s=sx; h=fld(p.xy+t.xy*s);      // three strokes meet at the vertical cut: no ray goes over it
    p+=t*s; thr*=exp(-ab*s); vec3 n=cut?vec3(sign(t.x),0.,0.):wall?vec3(h.xy/max(length(h.xy),1e-3),0.):skin(h,t.z>0.?1.:-1.,face);      // seen through a side wall the faces are what they are: flat
     float dn=dot(t,n); if(dn<.03){ n=normalize(n+t*(.03-dn)); dn=max(dot(t,n),.03); }
    vec3 o=refract(t,-n,uIor); float w=0.; if(dot(o,o)>0.){ w=1.-(F0+(1.-F0)*pow(1.-clamp(dot(o,n),0.,1.),5.)); g+=thr*w*look(o,uv,ov,m); }
    thr*=1.-w; if(i==3||max(thr.r,thr.b)<.06){ g+=thr*look(t,uv,ov,m); break; } t=reflect(t,n);
  }
#endif
  float jn=min(length(P.xy-vec2(uCut,uMeet.x)),length(P.xy-vec2(uCut,uMeet.y))); if(jn<.024)g=mix(look(refract(V,N,.8),uv,ov,2.)*mix(vec3(1.),blue,leaf),g,smoothstep(.008,.024,jn));      // where two strokes touch, simply see-through
  /* mirrored on the outside: the same water, two tall soft windows and the sun, which draw the lines along the bevels */
  vec3 Nw=uR*N, r0=reflect(V,N), Rw=uR*r0, L=vec3(-.5,.74,.45), Pw=uR*P; float wl=pane(Rw,vec3(-.777,.12,.618),vec2(.075,.75),.025), wr=pane(Rw,vec3(.8,.16,.578),vec2(.05,.6),.02), sl=max(dot(Rw,L),0.);
  vec3 r=look(r0,uv,ov,float(LENS)*mix(4.7,2.2,face))*mix(1.,.45,max(Rw.z,0.))*uRefl+vec3(.62,.84,1.)*(wl+.7*wr)*uStrip+vec3(.95,1.,1.)*(pow(sl,260.)*uSun+pow(sl,22.)*uSun*.03);
#if !LENS
  g+=blue*blue*uGlo*leaf*(.45+.55*c);
#endif
  vec3 col=g*(1.-F)+r*F+mix(uRim,blue*1.4,leaf*.6)*pow(1.-c,uRimP)*uRimS*(.4+.6*max(Nw.y,0.));
  col+=mix(vec3(.8,.95,1.),blue*1.5+.1,leaf*.7)*net*(.35+.65*clamp(dot(Nw,L)+.3,0.,1.));
  col*=(1.-uDark*smoothstep(-.35,.6,dot(Pw.xy,vec2(.62,-.78))))*uExpo;
  return mix(col,uTop-(uTop-.6)*exp(-(col-.6)/(uTop-.6)),step(.6,col));      // bright places keep their drawing
}
void main(){
  vec2 uv=uBox.xy+vec2(gl_FragCoord.x*uPx.x,1.-gl_FragCoord.y*uPx.y)*uBox.zw;
  /* two places in every pixel: the lines inside the glass stay calm while it turns (one on a slow phone) */
  vec3 dp=(dFdx(vP.xyz)+dFdy(vP.xyz))*.25*float(uN-1), Pw=uR*vP.xyz, col=vec3(0.); float net=web((Pw.xy-Pw.z*vec2(.5,-.7))*uCauS,uTime)*uCau; for(int k=0;k<uN;k++)col+=glass(vP.xyz+(k==0?dp:-dp),vP.w,uv,net); col/=float(uN);
  /* a little water between the eye and the glass, and the light rays of the picture that pass in front of it */
  vec3 w0=textureLod(uPic,uv,4.5).rgb, w1=textureLod(uPic,uv,1.5).rgb; col=mix(col,w0*w0,uVeil*(1.2-.7*Pw.y)); col+=max(w1*w1-w0*w0,0.)*uRay;
  oC=vec4(sqrt(max(col,0.)),1.)*uFade;
}`;

const loading = loadMesh(); loading.catch(() => { });      // starts with the module, beside the picture
const lin = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => Math.pow(v / 255, 2)); };
const ease = (w, t) => t <= 0 ? 0 : 1 - (1 + w * t) * Math.exp(-w * t);

export async function createPhoneLogo({ parent, picture, svgUrl, reduced = false, small = false, look = {}, before = null } = {}) {
  const wrap = document.createElement("div"), canvas = document.createElement("canvas"); wrap.setAttribute("aria-hidden", "true"); canvas.id = "pp-logo";
  wrap.style.cssText = "position:fixed;z-index:1;pointer-events:none;will-change:transform"; canvas.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;display:block"; wrap.append(canvas);
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, depth: true, stencil: false, premultipliedAlpha: true }); if (!gl) throw new Error("no WebGL2");
  let L = { ...LOOK, ...(Q.get("plTrace") === "1" ? TRACE : {}), ...look }, G = null, lost = false, raf = 0, held = null, told = null, seen = "";
  if (picture.complete && !picture.naturalWidth) throw new Error("no water picture");
  const mesh = await loading, skin = mesh.skin;
  before ? parent.insertBefore(wrap, before) : parent.append(wrap);
  const S = { on: false, t: 0, last: 0, tick: 0, frames: 0, w: 0, h: 0, cw: 0, ch: 0, x: 0, y: 0, unit: 0, shown: false, tier: 0, dpr: 0, median: 0, triangles: mesh.I / 3 };
  const finger = { on: false, x: 0, y: 0, to: [0, 0], at: [0, 0], v: [0, 0] };

  function build() {
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const p = gl.createProgram(), v = sh(gl.VERTEX_SHADER, VERT), f = sh(gl.FRAGMENT_SHADER, FRAG.replace("#version 300 es\n", `#version 300 es\n#define LENS ${L.lens ? 1 : 0}\n`)); gl.attachShader(p, v); gl.attachShader(p, f); gl.linkProgram(p);
    const buf = (target, data) => { const b = gl.createBuffer(); gl.bindBuffer(target, b); gl.bufferData(target, data, gl.STATIC_DRAW); return b; };
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    buf(gl.ARRAY_BUFFER, mesh.P); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); buf(gl.ELEMENT_ARRAY_BUFFER, mesh.X);
    const tex = (unit, wrapMode, min) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrapMode); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrapMode); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); };
    /* the picture at 768 px width is as sharp as bent glass can show it: 6.8 MB with its smaller copies instead of 15.8 */
    const c = document.createElement("canvas"); c.width = Math.min(768, picture.naturalWidth); c.height = Math.round(c.width * picture.naturalHeight / picture.naturalWidth); c.getContext("2d").drawImage(picture, 0, 0, c.width, c.height);
    tex(0, gl.MIRRORED_REPEAT, gl.LINEAR_MIPMAP_LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); c.width = c.height = 0;
    tex(1, gl.CLAMP_TO_EDGE, gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, skin.W, skin.H, 0, gl.RGBA, gl.FLOAT, skin.F);
    G = { p, f, v, u: null };
  }
  function ready() {      // the program is asked for its state only when it is about to be used: compiling runs beside the page
    if (G.u) return true; const x = gl.getExtension("KHR_parallel_shader_compile"); if (x && !gl.getProgramParameter(G.p, x.COMPLETION_STATUS_KHR)) return false;
    if (!gl.getProgramParameter(G.p, gl.LINK_STATUS)) { S.error = gl.getShaderInfoLog(G.f) || gl.getProgramInfoLog(G.p) || "link"; S.on = false; if (!gl.isContextLost()) console.warn("phone logo: shader", S.error); return false; }
    G.u = {}; const n = gl.getProgramParameter(G.p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(G.p, i); G.u[a.name] = gl.getUniformLocation(G.p, a.name); }
    gl.useProgram(G.p); gl.uniform1i(G.u.uPic, 0); gl.uniform1i(G.u.uFld, 1); gl.uniform4fv(G.u.uFB, skin.box); gl.uniform4fv(G.u.uLeaf, mesh.leaf); gl.uniform2fv(G.u.uMeet, skin.meet); gl.uniform1f(G.u.uHalf, mesh.half); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.clearColor(0, 0, 0, 0); material(); return true;
  }
  function material() {
    if (!G || !G.u) return; const u = G.u; gl.uniform4f(u.uG0, L.ior, L.bevel, L.crown, L.deep); gl.uniform4f(u.uG1, L.dispersion, L.boost, L.specular, L.reflect); gl.uniform4f(u.uG2, L.attenuation, L.brandBlueAbsorb, L.strip, L.sun); gl.uniform4f(u.uG3, L.rimStrength, L.rimPower, L.caustic, L.causticScale); gl.uniform4f(u.uG4, L.dark, L.veil, L.ray, L.exposure);
    gl.uniform4f(u.uG5, L.contrast, L.soft, L.top, L.neutral); gl.uniform4f(u.uG6, 0, L.chisel, L.lod, L.leafGlow); gl.uniform3fv(u.uTint, lin(L.attenuationColor)); gl.uniform3fv(u.uBlueA, lin(L.brandBlueColor)); gl.uniform3fv(u.uBlueB, lin(L.brandBlueDeep)); gl.uniform3fv(u.uRim, lin(L.rimColor)); gl.uniform4fv(u.uS0, L.band); gl.uniform4fv(u.uS1, L.cloud); gl.uniform3fv(u["uE[0]"], L.light.flatMap(lin));
  }
  function layout() {
    const W = innerWidth, H = innerHeight, low = W > H && H < 520, unit = Math.min(W * TUNE.width, H * (low ? .34 : .4)) / Math.min(1, mesh.aspect); S.w = W; S.h = H; S.unit = unit; S.cw = Math.round(unit * TUNE.box[0]); S.ch = Math.round(unit * TUNE.box[1]); S.x = Math.round(W / 2 - S.cw / 2); S.y = Math.round(H * (low ? TUNE.yLow : TUNE.y) - S.ch / 2); held = null;
    wrap.style.left = S.x + "px"; wrap.style.top = S.y + "px"; wrap.style.width = S.cw + "px"; wrap.style.height = S.ch + "px"; size();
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
    gl.uniform4f(u.uEye4, R[2] * D - R[1] * bob, R[5] * D - R[4] * bob, R[8] * D - R[7] * bob, bob); gl.uniform3f(u.uCam, 2 * D / TUNE.box[0], 2 * D / TUNE.box[1], D); gl.uniform2f(u.uPx, 1 / canvas.width, 1 / canvas.height); gl.uniform1f(u.uTime, time * L.causticSpeed); gl.uniform1f(u.uFade, fade); gl.uniform1i(u.uN, TUNE.tiers[S.tier][1]); place(rise);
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
    render(S.yaw, r * T.tip + live * T.nod * sin(T.nodTime, 1) + finger.at[1], live * T.bob * sin(T.bobTime, 0), rise, Math.min(1, t / .45), S.t); S.shown = true;
    if (reduced) { cancelAnimationFrame(raf); raf = 0; }
  }
  const start = () => { if (S.on && !raf && !lost) raf = requestAnimationFrame(draw); };
  /* the ring follows the finger a little and swings back slowly */
  const touch = e => { const p = e.touches && e.touches[0]; if (!S.on || reduced || !p || e.touches.length > 1) { if (finger.on) { finger.on = false; finger.to = [0, 0]; } return; } if (!finger.on) { finger.on = true; finger.x = p.clientX - finger.at[0] / T0 * innerWidth; finger.y = p.clientY; } const lim = v => v / Math.sqrt(1 + v * v); finger.to = [lim((p.clientX - finger.x) / innerWidth * 1.4) * TUNE.drag, lim((p.clientY - finger.y) / innerHeight * 1.6) * TUNE.dragTip]; }, T0 = TUNE.drag * 1.4;
  const end = () => { finger.on = false; finger.to = [0, 0]; }, resize = () => { if (Math.abs(innerWidth - S.w) > 2 || Math.abs(innerHeight - S.h) > 130) layout(); start(); };
  const opt = { passive: true }; for (const n of ["touchstart", "touchmove"]) addEventListener(n, touch, opt); for (const n of ["touchend", "touchcancel"]) addEventListener(n, end, opt); addEventListener("resize", resize);
  canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); lost = true; G = null; }); canvas.addEventListener("webglcontextrestored", () => { lost = false; try { build(); start(); } catch (error) { lost = true; } });
  layout(); build();
  return {
    canvas, state: S, tune: TUNE, gl,
    wake(fresh = false) { if (fresh) { S.t = 0; finger.at = [0, 0]; finger.v = [0, 0]; } if (!S.on) { S.on = true; S.last = S.tick = 0; } start(); },
    sleep() { S.on = false; cancelAnimationFrame(raf); raf = 0; end(); },
    dolly(d) { told = d ? { ...(told || {}), ...d } : null; held = null; start(); },
    layout, setLook(o) { L = { ...L, ...o }; if (G && G.u) material(); }, get look() { return { ...L }; },
    pose(yaw, pitch = 0, time = 5) { S.on = false; cancelAnimationFrame(raf); raf = 0; wrap.style.transform = "none"; S.rise = 0; if (G && ready()) render(yaw, pitch, 0, 0, 1, time); },
    dispose() { S.on = false; cancelAnimationFrame(raf); raf = 0; for (const n of ["touchstart", "touchmove"]) removeEventListener(n, touch); for (const n of ["touchend", "touchcancel"]) removeEventListener(n, end); removeEventListener("resize", resize); lost = true; gl.getExtension("WEBGL_lose_context")?.loseContext(); wrap.remove(); }
  };
}
