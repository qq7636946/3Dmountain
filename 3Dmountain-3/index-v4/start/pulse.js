/* 第一幕的光（2026-12-26）：畫面、構圖、石頭都是原來那一張，只把「光」換成真的跟著浪走。
   每一格先算四張小圖，再畫大畫面：
     1 浪   256 點：20 道有方向、有速度的浪，得到水面每一點的斜度
     2 光網 光穿過這片水面會往哪裡偏，把一張網格真的推過去；網格擠在一起的地方就亮
     3 光圖 畫面一半大小：每一點離多遠、被哪一道光照到（大畫面只要查一次）
     4 光束 原來那三束光，裡面一絲一絲的亮暗改成照同一片水面（畫面的 1/4 大小就夠，原來是整個畫面逐點算）
   另外有一道長浪，每 7.5 秒從遠處走到眼前：水面、光束、石頭和沙地上的光網、氣泡字都照「長浪走到哪裡」變亮變暗，是一起呼吸的。
   底圖每一點的遠近存在 far.bin（bake/act1）：光網會順著石頭彎。 */
import * as THREE from "three";
const HERE = new URL("./", import.meta.url).href, TILE = 12, LEVEL = -8, REST = -14, GX = 195, GY = 77, HIGH = 6.17, F = 668, CS = Math.cos(.18), SN = Math.sin(.18);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/* 浪：前面幾道是長的，從遠處往眼前走；後面是短的，方向平均散開（四面八方的浪交錯，光才會是一格一格的網）。每一道都剛好在 12 公尺的方格裡接得起來 */
function makeWaves(n, long) {
  let s = 77; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, W = [], seen = new Set();
  for (let i = 0; W.length < n && i < 4000; i++) { const w = W.length, big = w < long, u = big ? w / (long - 1) : (w - long) / (n - long - 1), len = big ? 5.8 * Math.pow(.44, u) : 2.7 * Math.pow(.27, u), dir = big ? Math.PI / 2 + (rnd() + rnd() - 1) * 1.3 : w * 2.39996 + rnd() * .7, m = Math.round(TILE / len * Math.cos(dir)), k = Math.round(TILE / len * Math.sin(dir)), id = m + "," + k; if (!m && !k || seen.has(id) || seen.has(-m + "," + -k)) { rnd(); continue; } seen.add(id);
    const kx = m * 2 * Math.PI / TILE, kz = k * 2 * Math.PI / TILE, K = Math.hypot(kx, kz); W.push({ kx, kz, K, a: (big ? .034 : .078) / Math.pow(K, big ? 1.15 : 1.9), w: Math.sqrt(9.81 * K) * .34, p: rnd() * 6.2832 }); }
  return W;
}
/* 長浪：0–1。q 是「光平面」上的位置：同一束光從水面走到海床 q 都一樣，所以水面、光束、海床在同一刻亮 */
const NET = `uniform sampler2D tNet, tNet2; uniform float uPN; float netAt(vec2 p){ return mix(textureLod(tNet,p,0.).r,textureLod(tNet2,p,0.).r,uPN)*5.; }`;
const SWELL = `float swell(vec2 q){ float a=q.y*.3696+q.x*.07-uPT*.8378+.9*sin(q.x*.19+uPT*.11), e=.5+.5*sin(a), b=.5+.5*sin(q.y*.113-q.x*.05-uPT*.3307); return e*e*(.62+.38*b)+.10*b; }`;
const swellAt = (x, z, t) => { const a = z * .3696 + x * .07 - t * .8378 + .9 * Math.sin(x * .19 + t * .11), e = .5 + .5 * Math.sin(a), b = .5 + .5 * Math.sin(z * .113 - x * .05 - t * .3307); return e * e * (.62 + .38 * b) + .10 * b; };

export function createPulse(gorge, ocean, { tier = "high", phone = false, reduced = false } = {}) {
  const lite = phone || tier === "low", Q = lite ? { wave: 128, net: 224, grid: 76 } : tier === "mid" ? { wave: 192, net: 320, grid: 104 } : { wave: 256, net: 384, grid: 128 }, { renderer, scene } = gorge, flat = new THREE.Camera(), N = lite ? 16 : 20, LONG = 6;
  const waves = makeWaves(N, LONG), wU = waves.map(() => new THREE.Vector4()), FOCUS = 1 / Math.sqrt(waves.slice(0, LONG).reduce((s, w) => s + (w.a * w.K * w.K) ** 2 / 2, 0));
  const rt = (n, m, o) => new THREE.WebGLRenderTarget(n, m, { depthBuffer: false, stencilBuffer: false, type: THREE.UnsignedByteType, colorSpace: THREE.NoColorSpace, ...o }), tiled = { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false };
  const wave = rt(Q.wave, Q.wave, { ...tiled, format: THREE.RGBAFormat }), nets = [0, 1].map(() => rt(Q.net, Q.net, { ...tiled, format: THREE.RedFormat })), beam = rt(8, 8, { format: THREE.RedFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }), lit = rt(8, 8, { format: THREE.RGBAFormat, type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
  if (!renderer.extensions.has("EXT_color_buffer_float") && !renderer.extensions.has("EXT_color_buffer_half_float")) throw Error("這張顯示卡不能畫半浮點的圖");
  const sun = new THREE.Vector3(-.1085, .663, -.741).normalize(), slope = new THREE.Vector2(sun.x / sun.y, sun.z / sun.y);
  /* 可以調的：flow 水面往眼前流多遠（公尺）、wob 水面被浪推多遠、top 水面亮暗的幅度、net 石頭上光網的底、beat 長浪經過時加多少、base 整片跟著亮暗、glow 光線最亮的地方加的光；focus 光網收得多緊；halo 光進來那裡的一圈光暈 */
  const look = { flow: 1.7, wob: .9, top: .75, net: .75, beat: 2.1, base: .55, glow: 1.0, focus: 2.6, mix: .95, beam: 1.22, halo: .34, beamBeat: .9, float: 1, ...(phone ? { top: .50, net: .55, beat: 1.4, glow: .75 } : {}) };
  const far0 = new THREE.DataTexture(new Uint16Array([60, 0, 0, 1].map(THREE.DataUtils.toHalfFloat)), 1, 1, THREE.RGBAFormat, THREE.HalfFloatType); far0.needsUpdate = true;   /* 遠近還沒載到（或拿不到）時先用這一點 */
  const U = { uPT: { value: 0 }, uPS: { value: slope }, uPOff: { value: new THREE.Vector4() }, uPA: { value: new THREE.Vector4() }, uPB: { value: new THREE.Vector4() }, uPC: { value: new THREE.Vector4() }, tWave: { value: wave.texture }, tNet: { value: nets[0].texture }, tNet2: { value: nets[1].texture }, uPN: { value: 1 }, tFar: { value: far0 }, tBeam: { value: beam.texture }, tLit: { value: lit.texture } };
  const tri = new THREE.BufferGeometry(); tri.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const raw = (vert, frag, uniforms, o) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vert, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, ...o }), pass = (geo, mat) => { const s = new THREE.Scene(), m = new THREE.Mesh(geo, mat); m.frustumCulled = false; s.add(m); s.matrixWorldAutoUpdate = false; m.matrixAutoUpdate = false; return { scene: s, mat }; };
  const SUM = `uniform vec4 uW[${N}];`;
  const pWave = pass(tri, raw(`in vec3 position; out vec2 v; void main(){ v=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`, `precision highp float; in vec2 v; out vec4 C; ${SUM}
void main(){ vec2 x=v*${TILE}.,s=vec2(0.); float f=0.; for(int i=0;i<${N};i++){ vec4 w=uW[i]; float a=dot(w.xy,x)+w.w; s+=w.xy*(w.z*cos(a)); if(i<${LONG}) f+=w.z*dot(w.xy,w.xy)*sin(dot(w.yx,x)+w.w); } C=vec4(s+.5,dot(s,s)*2.,smoothstep(.25,2.1,f*${FOCUS.toFixed(5)})); }`, { uW: { value: wU } }));
  const g = Q.grid, over = .16, span = 1 + 2 * over, gp = new Float32Array((g + 1) ** 2 * 2), gi = new Uint32Array(g * g * 6); for (let j = 0, k = 0; j <= g; j++) for (let i = 0; i <= g; i++) { gp[k++] = -over + span * i / g; gp[k++] = -over + span * j / g; } for (let j = 0, k = 0; j < g; j++) for (let i = 0; i < g; i++) { const a = j * (g + 1) + i, b = a + 1, c = a + g + 1, d = c + 1; gi.set(i + j & 1 ? [a, b, c, b, d, c] : [a, b, d, a, d, c], k); k += 6; }
  const grid = new THREE.BufferGeometry(); grid.setAttribute("position", new THREE.BufferAttribute(gp, 2)); grid.setIndex(new THREE.BufferAttribute(gi, 1)); grid.boundingSphere = new THREE.Sphere();
  const pNet = pass(grid, raw(`precision highp float; in vec2 position; out vec2 a; ${SUM} uniform float uFocus;
void main(){ vec2 x=position*${TILE}.,s=vec2(0.); for(int i=0;i<${N};i++){ vec4 w=uW[i]; s+=w.xy*(w.z*cos(dot(w.xy,x)+w.w)); } a=x; gl_Position=vec4((x+uFocus*s)/${TILE}.*2.-1.,0.,1.); }`, `precision highp float; in vec2 a; out vec4 C; void main(){ vec2 x=dFdx(a),y=dFdy(a); C=vec4(min(abs(x.x*y.y-x.y*y.x)*${((Q.net / TILE) ** 2).toFixed(3)},9.)*.2); }`, { uW: { value: wU }, uFocus: { value: 1 } }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, transparent: true, side: THREE.DoubleSide }));

  /* ---- 底圖那一層 ---- */
  const COMMON = `uniform float uPT; uniform vec2 uPS; uniform vec4 uPOff, uPA, uPB, uPC;
const vec2 FV=vec2(${(1552 / F).toFixed(5)},${(1013 / F).toFixed(5)});
vec3 dirOf(vec2 uv){ vec2 a=(uv-.5)*FV; return vec3(a.x,a.y*${CS.toFixed(6)}+${SN.toFixed(6)},a.y*${SN.toFixed(6)}-${CS.toFixed(6)}); }
`;
  /* 光圖（畫面一半大小，RGBA 半浮點）：每一點離多遠、被哪一道光照到。取圖都指定層級，分支才是真的分支，沒用到的那一半不會算。
     r＝整片加減的光，g＝只加在亮紋上的光，b＝正的是石頭上最亮的光紋、負的是「這裡是水面」，a＝1/距離（鏡頭輕輕浮的時候照它移動） */
  const LIGHT = `${NET}
uniform sampler2D tFar; uniform vec2 uRes; uniform float uSeaVidAspect, uSeaVidShift; varying vec2 vUv;
${COMMON}${SWELL}
vec4 farAt(vec2 uv){ return textureLod(tFar,vec2((uv.x*194.+.5)/195.,(uv.y*126.625+.5)/77.),0.); }
void main(){ float asp=uRes.x/max(uRes.y,1.); vec2 uv=(vUv-.5)*(asp>uSeaVidAspect?vec2(1.,uSeaVidAspect/asp):vec2(asp/uSeaVidAspect,1.))*.92+.5, o=uPOff.xy/FV; uv.y=clamp(uv.y+uSeaVidShift,.004,.996);
  vec4 A=farAt(uv); vec3 D=dirOf(uv); float open=(1.-A.y)*smoothstep(.27,.43,D.y), iz=1./mix(A.x,${HIGH.toFixed(2)}/max(D.y,.12),open);
  A=farAt(uv+o*iz);
  uv+=o*iz; D=dirOf(uv); open=(1.-A.y)*smoothstep(.27,.43,D.y); float r, g=0., b;
  if(open>.002){ vec2 q=D.xz*(${HIGH.toFixed(2)}/max(D.y,.12))+vec2(0.,-1.5); float u=open*(swell(q)-.40)*uPA.z; r=.30*u; g=u; b=-open; }
  else { float low=(1.-A.y)*smoothstep(-.07,-.17,D.y), d=mix(A.x,3.8/max(-D.y,.06),low), f=mix(A.z,.85,low), stone=max(A.y,low*.8); vec3 P=vec3(0.,${REST}.,-1.5)+D*d; vec2 q=P.xz-(P.y-(${LEVEL}.))*uPS; float G=swell(q);
    float wide=A.w*932./uRes.y; bool sand=A.w>.006; vec2 p=q*.08333, e=sand?normalize(D.xz)*min(wide,.22)*.0225:vec2(0.);   /* 沙地被壓得很扁，光網一條線不到一點寬，會碎成一段一段的白線：沿著看過去的方向取兩次平均，再遠就慢慢淡掉 */
    float n1=netAt(p+e), n2=netAt(sand?p-e:mat2(.77,.64,-.64,.77)*q*.0531+vec2(.17,.39)), n=sand?mix((n1+n2)*.5,1.,smoothstep(.10,.34,wide)):mix(n1,n1*n2,.36), dim=exp(-d*.045), lit=f*f*(.35+.65*f);
    float web=(n-1.)*lit*dim*(uPB.x+uPB.y*G); r=stone*((sand?clamp(web,-.28,.45):web)+(G-.40)*uPB.z); n=max(n-1.15,0.); b=stone*lit*dim*n/(1.+n*.45)*(.10+G)*uPB.w*(sand?.65:1.25); }
  gl_FragColor=vec4(r,g,b,iz); }`;
  const PLATE = `uniform sampler2D tWave, tLit;
${COMMON}vec2 uvOf(vec2 e){ vec2 u=vec2(e.x,${(CS * HIGH).toFixed(5)}+${SN.toFixed(6)}*e.y)/max(${(SN * HIGH).toFixed(5)}-${CS.toFixed(6)}*e.y,.05)/FV+.5; u.y=1.-abs(1.-u.y); return clamp(u,.002,.998); }
/* 底圖上這一點現在的顏色（還沒調色）；gain＝光網和長浪造成的倍數。電腦：水面一直往眼前流（讀兩次底圖交替）；手機：只讀一次，水面跟著長浪前後推（真的水在浪裡就是這樣走），少一次讀圖 */
vec3 plateLight(vec2 uv, vec2 scr, out float gain, out float spark){
  vec4 l=textureLod(tLit,scr,0.); vec3 c; float open=max(-l.b,0.), hl=0.; spark=max(l.b,0.); uv+=uPOff.xy/FV*l.a;
${lite ? `  if(open>.002){ vec2 a=(uv-.5)*FV; float h=max(a.y*${CS.toFixed(6)}+${SN.toFixed(6)},.12), t=${HIGH.toFixed(2)}/h, edge=open*(1.-smoothstep(.90,1.,uv.y)); vec2 q=vec2(a.x,a.y*${SN.toFixed(6)}-${CS.toFixed(6)})*t+vec2(0.,-1.5), s=(textureLod(tWave,q*.08333,0.).rg-.5)*(uPA.y*smoothstep(38.,14.,t)); s.y+=.55*sin(q.y*.3696+q.x*.07-uPT*.8378);
    c=textureLod(tSeaVid,clamp(uv+vec2(s.x+a.x*s.y,h*s.y)*(edge/t)/FV,.002,.998),0.).rgb; hl=smoothstep(.30,.74,c.g); }` : `  if(open>.002){ vec3 D=dirOf(uv); float t=${HIGH.toFixed(2)}/max(D.y,.12); vec2 e=D.xz*t, q=e+vec2(0.,-1.5), s=(textureLod(tWave,q*.08333,0.).rg-.5)*smoothstep(38.,14.,t);
    float f=uPT*.1333+.26*sin(q.x*.37+1.3*sin(q.y*.21))+.10*sin(q.x*1.1-q.y*.5), f0=fract(f), f1=fract(f+.5), w=abs(2.*f0-1.), edge=open*(1.-smoothstep(.90,1.,uv.y)); vec2 k=vec2(.05,1.)*(uPA.x*edge), wob=s*(uPA.y*edge);
    vec3 a=textureLod(tSeaVid,uvOf(e-k*(f0-.5)+wob),0.).rgb, b=textureLod(tSeaVid,uvOf(e-k*(f1-.5)+wob),0.).rgb; w=smoothstep(.12,.88,w+(b.g-a.g)*.9); c=mix(a,b,w); hl=smoothstep(.30,.74,c.g); }`}
  else c=textureLod(tSeaVid,clamp(uv,.002,.998),0.).rgb;
  gain=max(1.+l.r+hl*l.g,.30); return c; }
`;
  const PLATE_USE = `float gain, spark; vec3 raw = plateLight(vUv, scr, gain, spark);
        vec3 vLin = raw * (raw * (raw * 0.305306011 + 0.682171111) + 0.012522878);
        float vl = dot(vLin, vec3(0.2126, 0.7152, 0.0722));
        vec3 oceanTint = mix(uBgLow * 1.12, mix(uBgMid * 1.12, uRiseWindowColor * 0.95, smoothstep(0.46, 0.94, scr.y)), smoothstep(0.0, 0.72, pow(max(vl, 0.0), 0.78)));
        vec3 coolGrade = oceanTint * (0.46 + 1.48 * vl);
        vec3 reefNatural = vLin * mix(vec3(0.74, 0.93, 1.08), vec3(0.84, 0.97, 1.05), smoothstep(0.42, 0.85, scr.y));
        vec3 fused = mix(coolGrade, reefNatural, uSeaVidColor) * uSeaVidGain * gain + PCOL * spark * (.05 + .9 * vl); fused *= mix(vec3(1.), vec3(.84, .985, 1.07), smoothstep(0.55, 0.95, scr.y) * smoothstep(.22, .85, vl)); { vec3 h = max(fused - .56, 0.); fused = min(fused, .56) + h / (1. + h * 2.) * vec3(.78, .97, 1.06); }
        float topZone = smoothstep(0.55, 0.95, scr.y), causNet = 0.0, reefZone = 0.0;
`;
  let pLit = null; const FULL = "varying vec2 vUv; void main(){ vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }";
  /* 換掉 main 裡「底圖」那一段，並且在底圖整個蓋住的時候不算後面看不到的河床和水面 */
  function plate(m) {
    let f = m.fragmentShader; const cut = (a, b, put) => { const i = f.indexOf(a), j = b ? f.indexOf(b, i) : i + a.length; if (i < 0 || j < 0) throw Error("第一幕：找不到 " + a.slice(0, 40)); f = f.slice(0, i) + put + f.slice(j); };
    const pic = !f.includes("throughSurface"), main = f.indexOf("void main()"); f = f.slice(0, main) + PLATE + f.slice(main);
    if (pic) { cut("vec2 wRip", "float titleZone", PLATE_USE.replace("PCOL", "vec3(.62,.84,.95)").replace(/, causNet.*;/, ";")); cut("color = mix(color, fused, vMix);", null, "color = mix(color, fused, mix(vMix, max(vMix, uPC.x), smoothstep(8., 11.5, -eye.y)));"); }
    else { cut("color = riverbedLight(bed, bedT, shelf, color);", null, "if (plate < 1.) color = mix(riverbedLight(bed, bedT, shelf, color), color, plate);"); cut("vec2 wRip", "float titleZone", PLATE_USE.replace("PCOL", "uRiseCausticColor") + "        fused += max(color - uBgMid * 0.55, vec3(0.0)) * topZone * 0.22;\n"); cut("vMix += .02 * plate * topZone * (1. - smoothstep(.88, 1., vMix));", null, "vMix = mix(vMix, max(vMix, uPC.x), plate);"); }
    m.fragmentShader = f; Object.assign(m.uniforms, U); m.needsUpdate = true;
    pLit ||= pass(tri, new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: m.uniforms, vertexShader: FULL, fragmentShader: LIGHT }));
  }

  /* ---- 光束：同樣的三束，裡面的絲照浪走 ---- */
  let pBeam = null; const beamColor = { value: new THREE.Color(.42, .80, 1.0) }, beamU = { uRes: { value: new THREE.Vector2(8, 8) } };
  function shafts(out) {
    const G = ocean.waterShaftsGLSL, i = G.indexOf("float broad"), j = G.indexOf("vec3 weights"); if (i < 0 || j < 0) throw Error("第一幕：光束的程式不一樣了");
    const body = G.slice(0, i) + `float hitL = clamp(-dot(start, direction) / max(dot(direction, direction), 0.002), 0.0, reach), down = depth.x + depth.y * hitL; vec2 foot = start + direction * hitL;
  /* 一絲一絲的光：三種粗細疊起來，斜著讀浪的圖，才看不出重複 */
  float a1 = texture2D(tWave, vec2(foot.x * .27, foot.x * .11 + foot.y * .05 + .13)).a, a2 = texture2D(tWave, vec2(foot.x * .71 + .37, foot.x * -.23 + foot.y * .08 + .21)).a, a3 = netAt(vec2(foot.x * .31 + .5, foot.x * .17 + foot.y * .03 + .4));
  float strands = (.40 + .62 * a1 + .50 * a2) * mix(1., clamp(a3, .30, 2.4), .46 * exp(-down * .07)) * uPC.y;
  ` + G.slice(j);
    pBeam = pass(tri, new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { ...out.uniforms, ...U, ...beamU }, vertexShader: FULL,
      fragmentShader: `uniform vec2 uRes, uRiseOptics; uniform vec3 uCamPos, uCamR, uCamU, uCamF; uniform float uTanH, uSurfY; ${NET} uniform sampler2D tWave; uniform vec4 uPC; varying vec2 vUv;\n${ocean.riseLightGLSL}\n${body}\nvoid main(){ vec2 e = vUv * 2. - 1. + vec2(0., uRiseOptics.y); vec3 ray = normalize(uCamF + (e.x * (uRes.x / uRes.y) * uCamR + e.y * uCamU) * uTanH); vec3 eye = uCamPos - vec3(0., uSurfY, 0.); vec3 to = normalize(vec3(uRiseWindow.x, 0., uRiseWindow.y) - eye); float c = 1. - dot(ray, to), halo = (.62 * exp(-c * 5.5) + .38 * exp(-c * 34.)) * uPC.z * uRiseSunAmount * uRiseRayStrength;
  gl_FragColor = vec4(sqrt(clamp((waterShafts(eye, ray) + halo) * .5, 0., 1.))); }` }));
    const line = "float shafts = waterShafts(eye, ray);"; if (!out.fragmentShader.includes(line)) throw Error("第一幕：合成的程式不一樣了"); out.fragmentShader = "uniform sampler2D tBeam;\n" + out.fragmentShader.replace(line, "float shafts = texture2D(tBeam, uv).r; shafts *= shafts * 2.;"); out.uniforms.tBeam = U.tBeam; out.uniforms.uRiseRayColor = beamColor; out.needsUpdate = true;
  }
  /* 氣泡字也吃同一道光 */
  const LETTER = { vert: ["vBubble = bubble;\n}", `vBubble = bubble;
  { vec2 lq = w.xz - (w.y - (${LEVEL}.0)) * uPS; float sw = swell(lq), fine = netAt(lq * .16 + vec2(0., w.y * .11)); vLit = .84 + .62 * sw + .34 * (fine - 1.0) * (.35 + sw); }
}`], frag: ["alpha = 1.0-exp(-visibility*(body+shine));", "alpha = 1.0-exp(-visibility*(body+shine)*max(vLit, .25));"] };
  function letters() { scene.traverse(m => { const a = m.material; if (a?.uniforms?.uPT || !a?.fragmentShader?.includes(LETTER.frag[0]) || !a.vertexShader.includes(LETTER.vert[0])) return; a.vertexShader = `uniform vec2 uPS; uniform float uPT; ${NET} varying float vLit;\n${SWELL}\n` + a.vertexShader.replace(...LETTER.vert); a.fragmentShader = "varying float vLit;\n" + a.fragmentShader.replace(...LETTER.frag); Object.assign(a.uniforms, { uPS: U.uPS, uPT: U.uPT, tNet: U.tNet, tNet2: U.tNet2, uPN: U.uPN }); a.needsUpdate = true; }); }

  /* 裝上去：底圖那一層現在就換；合成那一道要等舊模組編譯的時候才看得到，在那一刻換 */
  scene.traverse(m => { if (m.material?.uniforms?.tSeaVid && m.material.fragmentShader.includes("uSeaVidMix")) plate(m.material); });
  let out = null; const ask = renderer.compileAsync; renderer.compileAsync = function (s, ...r) {
    let mine = false; s.traverse?.(m => { const a = m.material; if (!out && a?.uniforms?.uMode && a.uniforms.tB && a.fragmentShader.includes("waterShafts(eye, ray)")) { out = a; mine = true; shafts(a); } });
    const job = ask.call(renderer, s, ...r); if (!mine) return job; const keep = renderer.getRenderTarget(); renderer.setRenderTarget(beam); const b = ask.call(renderer, pBeam.scene, flat); renderer.setRenderTarget(keep); return Promise.all([job, b]).then(v => v[0]); };
  async function load() {
    const bin = await fetch(HERE + "far.bin").then(r => { if (!r.ok) throw Error("far.bin " + r.status); return r.arrayBuffer(); }), d = new Uint16Array(bin, 0, GX * GY), c = new Uint8Array(bin, GX * GY * 2), z = new Float32Array(GX * GY); for (let i = 0; i < z.length; i++) z[i] = 2 * Math.pow(16, d[i] / 65535);
    const at = (i, j) => { i = clamp(i, 0, GX - 1); j = clamp(j, 0, GY - 1); const q = z[j * GX + i], X = (i * 8 - 776) / F * q, Y = (506 - (405 + j * 8)) / F * q; return [X, Y * CS + q * SN, Y * SN - q * CS]; }, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], H = THREE.DataUtils.toHalfFloat, px = new Uint16Array(GX * GY * 4);
    /* 前後兩顆石頭（或石頭和沙地）交界的那一格，遠近是跳過去的，光網在那裡會碎成一串小亮點：找出這些格子，光網到那裡淡掉。平面的 1/距離 在畫面上是直線，不是直線的地方就是交界 */
    const near = (i, j) => 1 / z[clamp(j, 0, GY - 1) * GX + clamp(i, 0, GX - 1)], calm = (i, j) => { const o = near(i, j), a = near(i - 1, j), b = near(i + 1, j), c = near(i, j - 1), e = near(i, j + 1); return 1 - ss(.035, .11, Math.max(Math.abs(a + b - 2 * o), Math.abs(c + e - 2 * o)) / Math.max(o, a, b, c, e)); };
    const cut = new Float32Array(GX * GY), soft = (i, j) => { let m = 1; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) m = Math.min(m, cut[clamp(j + b, 0, GY - 1) * GX + clamp(i + a, 0, GX - 1)] + (a && b ? .45 : a || b ? .3 : 0)); return m; }; for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) cut[j * GX + i] = calm(i, j);
    /* 沙地：每一排的遠近都一樣的那一片（石頭會高出來）。a 存「畫面往上一點，在沙地上跨過幾公尺」 */
    const row = Array.from({ length: GY }, (_, j) => Array.from({ length: 49 }, (_, i) => near(78 + i, j)).sort((a, b) => a - b)[24]), sandy = (i, j) => { if (j < 55 || c[j * GX + i] < 200 || Math.abs(near(i, j) / row[j] - 1) > .03) return 0; const a = at(i, j - 1), b = at(i, j + 1), k = slope; return Math.hypot(a[0] - b[0] - (a[1] - b[1]) * k.x, a[2] - b[2] - (a[1] - b[1]) * k.y) / (Math.min(j + 1, GY - 1) - j + 1) / 8; };
    for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) { const u = sub(at(i + 2, j), at(i - 2, j)), v = sub(at(i, j - 2), at(i, j + 2)), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], L = Math.hypot(...n) || 1, k = ((GY - 1 - j) * GX + i) * 4, s = j * GX + i; px[k] = H(z[s]); px[k + 1] = H(j < 2 ? 0 : c[s] / 255); px[k + 2] = H(clamp(((n[0] * sun.x + n[1] * sun.y + n[2] * sun.z) / L + .35) / 1.05) * soft(i, j)); px[k + 3] = H(sandy(i, j)); }
    const t = new THREE.DataTexture(px, GX, GY, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; U.tFar.value = t; renderer.initTexture(t);
  }
  let bob = 0, t = 0, last = null, fresh = true, pace = 1 / 60, head = 1, odd = false; const seen = { x: 0, y: 0 }, when = [0, 0], set = at => waves.forEach((w, i) => { wU[i].set(w.kx, w.kz, w.a, (w.p - w.w * at) % 6.283185307); }); const size = new THREE.Vector2(), clearWas = new THREE.Color();
  const wipe = () => { const c = renderer.getRenderTarget(), a = renderer.getClearAlpha(); renderer.getClearColor(clearWas); renderer.setRenderTarget(beam); renderer.setClearColor(0, 0); renderer.clear(true, false, false); renderer.setClearColor(clearWas, a); renderer.setRenderTarget(c); pulse.dark = true; };
  /* 每一格，在舊模組畫大畫面之前 */
  function frame(s) {
    const now = s.time || 0, dt = last === null ? 0 : clamp(now - last, 0, .1); last = now; if (s.live !== false && !reduced) t += dt; const y = s.camY; if (y > -1.2) { if (!pulse.dark) wipe(); return; }   /* 從選單跳走過：上次的光束還留在圖裡，擦掉 */ U.uPT.value = t; const L = look;
    U.uPA.value.set(L.flow, L.wob, L.top, 0); { const k = U.tFar.value === far0 ? 0 : 1; U.uPB.value.set(L.net * k, L.beat * k, L.base * k, L.glow * k); } U.uPC.value.set(L.mix, L.beam, L.halo * (.45 + .75 * swellAt(0, -9, t)), 0); U.uPOff.value.set(s.camX || 0, bob, 0, 0); bob = 0;   /* 只跟著鏡頭輕輕浮的那一點點：近的石頭動得多、遠的動得少 */
    /* 手機：鏡頭停著的時候，光每兩格算一次（一秒 30 次，光走得很慢，看不出差別）；一滑動就每格都算 */
    const o4 = U.uPOff.value, still = Math.abs(o4.x - seen.x) + Math.abs(o4.y - seen.y) < .006 && !fresh; seen.x = o4.x; seen.y = o4.y; const rest = pulse.half && still && (odd = !odd);
    const u = out?.uniforms; if (u?.uRiseWave) { const o = u.uRiseWindow.value, k = L.beamBeat, a = (dx, dz, l) => 2 * swellAt(o.x + dx, o.y + dz, t - l) - .75; u.uRiseWave.value.set(a(-1.52, 1.35, .5) * k, a(-.24, .06, 0) * k, a(1.22, -1.04, -.5) * k); }
    const c = renderer.getRenderTarget(), clearA = renderer.getClearAlpha(); renderer.getClearColor(clearWas);
    if (fresh || dt && !rest) { set(t); renderer.setRenderTarget(wave); renderer.render(pWave.scene, flat); }
    /* 光網比較重：每兩格才算一張，算的是「兩格以後」的樣子，畫面在前後兩張之間慢慢換，看起來和每格都算一樣順 */
    pace += (clamp(dt, .004, .05) - pace) * .1; const cast = (k, at) => { set(at); pNet.mat.uniforms.uFocus.value = L.focus * (1 + .16 * Math.sin(-18 * .3696 - at * .8378)); renderer.setRenderTarget(nets[k]); renderer.setClearColor(0, 0); renderer.clear(true, false, false); renderer.render(pNet.scene, flat); when[k] = at; };
    if (fresh || t > when[head] + .2 || t < when[1 - head] - .01) { cast(1 - head, t); cast(head, t + pace * 2); } else if (dt && t > when[head] - pace * .5) { head = 1 - head; cast(head, Math.max(t, when[1 - head]) + pace * 2); }
    U.tNet.value = nets[1 - head].texture; U.tNet2.value = nets[head].texture; U.uPN.value = clamp((t - when[1 - head]) / Math.max(when[head] - when[1 - head], 1e-4)); fresh = false;
    if (!rest) { renderer.getDrawingBufferSize(size); const lw = Math.ceil(size.x / 2), lh = Math.ceil(size.y / 2); if (lit.width !== lw || lit.height !== lh) lit.setSize(lw, lh); renderer.setRenderTarget(lit); renderer.render(pLit.scene, flat);
    if (pBeam && (u.uRiseRayStrength.value > 0)) { const bw = Math.max(64, Math.ceil(size.x / 4)), bh = Math.max(48, Math.ceil(size.y / 4)); if (beam.width !== bw || beam.height !== bh) beam.setSize(bw, bh); beamU.uRes.value.set(bw, bh); renderer.setRenderTarget(beam); renderer.render(pBeam.scene, flat); pulse.dark = false; } else if (!pulse.dark) { renderer.setRenderTarget(beam); renderer.setClearColor(0, 0); renderer.clear(true, false, false); pulse.dark = true; } }
    renderer.setClearColor(clearWas, clearA); renderer.setRenderTarget(c);
  }
  const pulse = { look, U, waves, scenes: { wave: pWave.scene, net: pNet.scene, lit: pLit.scene, get beam() { return pBeam?.scene; } }, targets: { wave, nets, lit, beam }, load, letters, frame, dark: false, half: lite, get out() { return out; }, get t() { return t; },
    /* 鏡頭跟著長浪輕輕浮：公尺 */
    float(rest) { const k = reduced ? 0 : rest * look.float; bob = .040 * Math.sin(t * .8378 + 1.2) * k; return { x: .055 * Math.sin(t * .571) * k, y: bob }; },
    async warm() { const keep = renderer.getRenderTarget(); await Promise.all([[pWave.scene, wave], [pNet.scene, nets[0]], [pLit.scene, lit]].map(([s, r]) => { renderer.setRenderTarget(r); return ask.call(renderer, s, flat); })); renderer.setRenderTarget(keep); } };
  return pulse;
}
