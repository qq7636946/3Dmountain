/* 河岸的草(和 index3 同一套,2026-12-29) */
import * as THREE from "three";
import { U, LIGHT, TALL, tallAt, CAPE } from "./light.js";
import { grab } from "./feed.js";

/* 河岸的草（2026-12-26：山谷邊的草要像 index-v3）
   每片葉子是一條真的彎弧，葉尖透光、根部暗，夾著抽穗的細莖和很小的花；葉形、顏色、風照 index-v3 的草。
   和 v3 不同的是省：站在哪裡、曬到多少太陽、頭上多少天空都離線算好（bake/bank/grass_place.py → grass.bin），
   一格一格分好存在顯示卡裡，不必每一格畫面重送；看不到的格子不畫，越遠葉子越少、越粗，光全部在頂點上算，每個點只填顏色。 */
const SKYLIGHT = [.89, 1.52, 2.65];
const SUNLIGHT = [2.228, 2.070, 1.938];   /* 一張白紙在天空下、陽光下有多亮（和 bake/world.py 量到的一樣），海鷗也用 */
const TONE = `vec3 tone(vec3 x){ return x*(x+.387)/(x*(x+.557)+.0621); }`;   /* 真實亮度 → 畫面顏色：貼近烘焙時用的那條曲線 */
const GU = {
  uSunL: { value: new THREE.Vector3(...SUNLIGHT) },
  uSkyL: { value: new THREE.Vector3(1.22, 1.52, 2.05) },
  uGain: { value: new THREE.Vector4(1.26, 1.02, .57, .86) },    /* 迎光、透光、天光、全部 */
  uFresh: { value: 1.28 },                                    /* 綠色多鮮：1＝照頁面的調色，大一點更鮮 */
  uWind: { value: 1.12 }
};
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const rnd = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/* 多遠還留多少叢：[開始變疏, 變少, 全部不見]（以 52 度視角、900 點高的畫面換算的距離）；多遠剩幾片葉子 */
const FAR = { grass: [9, 27, 52], ledge: [7, 16, 30], stalk: [9, 24, 34], flower: [9, 22, 40] }, keep = (q, f) => mix(1, .38, ss(f[0], f[1], q)) * (1 - ss(f[1], f[2], q)), blades = q => mix(mix(17, 12, ss(3, 7, q)), 7, ss(10, 21, q));
const HEAD = /* glsl */`precision highp float;
layout(location=4) in vec4 iA; layout(location=5) in vec4 iB; layout(location=6) in vec4 iC; layout(location=7) in vec4 iD; uniform mat4 viewMatrix, projectionMatrix; uniform vec3 uLo, uEx, uFar, uSunL, uSkyL; uniform vec4 uGain; uniform float uZoom, uPx, uMin, uGone, uWind, uFresh, uShare; uniform vec4 uL, uR; uniform uint uSeg; out vec3 vC;
${LIGHT} ${TALL} ${TONE}
/* 一陣一陣的風：幾道慢慢推過去的波疊在一起 */
float gustAt(vec2 p){ float a=dot(p,vec2(1.24,-.49))-uTime*1.33, b=dot(p,vec2(.28,.70))+uTime*.38; return .5+.32*sin(a+1.4*sin(b))+.18*sin(a*.53+b*1.7+2.); }
/* 畫面左右兩邊以外的草、這一段路上被石頭擋住的草（iD.zw，一段一個位元，bake/bank/grass_mask.py 算好的）：在最前面就收工，後面的光和彎度都不用算 */
bool off(vec3 O, float size){ return min(dot(uL,vec4(O,1.)),dot(uR,vec4(O,1.)))<-1.5*size; }
float keep(float q){ return mix(1.,.38,smoothstep(uFar.x,uFar.y,q))*(1.-smoothstep(uFar.y,uFar.z,q)); }
vec3 shown(vec3 c, vec3 P){ c=toneBy(tone(c*uGain.w),0.); return airOn(max(mix(vec3(dot(c,vec3(.3,.59,.11))),c,uFresh),0.),P); }`;
const BLADE = /* glsl */`layout(location=0) in vec3 position; layout(location=1) in vec4 aB; layout(location=2) in vec4 aC; layout(location=3) in float aR;
void main(){ vC=vec3(0.); gl_Position=vec4(0.,0.,2.,1.);
  vec3 O=uLo+iA.xyz*uEx; O.y=tall(O); float size=iA.w*.9; if(uSeg<16u&&((uint(iD.z*255.+.5)|uint(iD.w*255.+.5)<<8)>>uSeg&1u)==0u||off(O,size)) return;
  float d0=distance(uCam,O), q=d0*uZoom, dn=keep(q), g=clamp((dn*1.16-iC.x*uShare)/.16,0.,1.)*uGone, ear=aC.w;
  float on=ear>.5?1.:clamp(mix(mix(17.,12.,smoothstep(3.,7.,q)),7.,smoothstep(10.,21.,q))-aR,0.,1.); if(g*on<=.002) return;
  float sd=iC.y, t=position.y, wd=position.z, a=aB.x+sd*6.2832, L=size*aB.z*g*mix(.4,1.,on); vec2 dir=vec2(cos(a),sin(a)), ro=vec2(cos(a+aC.y),sin(a+aC.y))*aB.y*size*mix(.55,.85,sd), rt=O.xz+ro;
  vec4 B=iB*4.016-2.008; vec2 sl=B.zw, bd=B.xy; float gy=O.y+dot(sl,ro), wet=smoothstep(-.01,.055,gy); L*=wet; if(wet<.5||L<=.002) return;   /* 腳泡在水裡的那幾片整片不要，不然會剩一截綠色的碎片 */
  /* 越遠節數越少（4 → 3 → 2 點）：換過去之前，中間的點先慢慢滑到粗的那一種的位置，換的那一格才看不出來。收成三角形會少四成面積，所以下面的 hold 把寬度和亮度補回來 */
  if(ear<.5&&t>.01&&t<.99){ t=mix(t,t<.5?.60:1.,abs(t-.60)<.02?smoothstep(13.5,18.6,q):smoothstep(4.2,6.4,q)); wd=(.55+.45*smoothstep(0.,.28,t))*sqrt(max(1.-t,0.)); }
  /* 風：一陣一陣輕輕推過去 */
  float gust=gustAt(rt), fl=sin(uTime*2.1+rt.x*3.1+rt.y*2.3+aB.x*5.)*.5+sin(uTime*3.7+aB.x*9.+rt.y*4.)*.25;
  vec2 bend=dir*aB.w+bd+(vec2(.83,-.29)*(gust-.38)*.71+dir*fl*.063)*uWind; float k=max(length(bend),.06); vec2 nb=bend/k; k=min(k,1.5); float t0=.10*k, th=t0+k*t;
  vec3 P=vec3(rt.x,gy-.035-.063*(1.-t)*size,rt.y)+vec3(nb.x,0.,nb.y)*L*(cos(t0)-cos(th))/k+vec3(0.,1.,0.)*L*(sin(th)-sin(t0))/k;
  vec3 T=vec3(nb.x*sin(th),cos(th),nb.y*sin(th)), nu=vec3(-nb.x*cos(th),sin(th),-nb.y*cos(th)), V=uCam-P; float d=length(V); V/=d;
  vec3 s1=vec3(-nb.y,0.,nb.x), s2=normalize(cross(T,V)+1e-4); s1=normalize(mix(s1*sign(dot(s1,s2)+1e-4),s2,mix(.55,1.,ear)));
  float hold=(1.-ear)*smoothstep(13.5,18.6,q)*(1.-smoothstep(22.,36.,q)), wq=mix(mix(1.,1.18,smoothstep(3.,7.,q)),2.05,smoothstep(10.,21.,q))*(1.+.75*hold), w=aC.x*(wd*(1.+.27*(1.-t)))*(ear>.5?1.:wq)*mix(1.7,1.,dn)*mix(.8,1.2,sd); w=max(w,uMin*d/uPx*min(wd*3.,1.)*mix(1.,.8,t)); P+=s1*position.x*w; gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
  t=mix(t,t<.5?.27:.78,hold);   /* 只剩根和尖兩個點時，中間最亮的那一段取不到，整片會暗下去：改取根上面一點、尖下面一點的顏色 */
  /* 顏色：根部接地面的深綠，葉尖淡；一片一片深淺不同，偶爾一片枯的 */
  float v1=fract(sd*13.7+aC.z), v2=fract(sd*3.7+aC.z*.35), tn=(.42+.97*v1)*mix(.47,1.28,iD.y), pt=iD.x;
  vec3 leaf=mix(mix(vec3(.061,.173,.088),vec3(.135,.216,.073),pt),vec3(.221,.254,.092),smoothstep(.62,1.,v2*.7+pt*.42)*.55); leaf=mix(leaf,vec3(.330,.300,.185),step(.945,fract(v2*7.3+aB.x)));
  vec3 al=mix(vec3(.058,.096,.049),leaf*tn,smoothstep(0.,.34,t)*.86+.14*t); al=mix(al,al*1.16+vec3(.088,.081,.025),t*t*.9); al=mix(al,mix(vec3(.31,.34,.22),vec3(.34,.30,.24),v2)*tn,ear*smoothstep(.76,.84,t));
  /* 光：迎著太陽亮、背著太陽的葉子會透光；往根部暗下去 */
  vec3 nf=nu*sign(dot(nu,V)+1e-4), n=normalize(mix(nf,vec3(0.,1.,0.),.45)+s1*position.x*.35); float ao=mix(.26,1.,smoothstep(-.02,.86,t)), nl=dot(n,uSunDir), back=max(dot(-V,uSunDir),0.), thru=max(-dot(nf,uSunDir),0.); vec3 sun=uSunL*uSun*iC.z*ao;
  vec3 c=al*(sun*max((nl+.25)/1.25,0.)*uGain.x+uSkyL*uAmb*(.40+.60*iC.w)*(.62+.38*t)*ao*uGain.z)+al*vec3(1.22,1.09,.64)*sun*(.30+thru*1.4+back*back*back*1.49)*uGain.y*smoothstep(.28,.95,t);
  c*=mix(.81,1.19,gust)*mix(1.,.68,smoothstep(.86,1.,t)*(1.-ear)); vC=shown(c,P); }`;
/* 花：一枝五朵，很小；一片裡大多同一種顏色 */
const FLOWER = /* glsl */`layout(location=0) in vec3 position; layout(location=1) in vec4 aB;
void main(){ vC=vec3(0.); gl_Position=vec4(0.,0.,2.,1.); vec3 O=uLo+iA.xyz*uEx; O.y=tall(O); float size=iA.w*.9; if(off(O,size)) return; float d0=distance(uCam,O), g=clamp((keep(d0*uZoom)*1.16-iC.x*uShare)/.16,0.,1.)*uGone; if(g<=.002) return;
  float sd=iC.y, a=sd*6.2832+aB.x, L=size*aB.y*g; vec2 dir=vec2(cos(a),sin(a)), ro=dir*size*.26, rt=O.xz+ro; float gust=gustAt(rt); vec4 B=iB*4.016-2.008; vec2 lean=dir*.30+vec2(.80,-.30)*(gust-.38)*.34*uWind+B.xy*.35;
  float t=aB.z, y=O.y+dot(B.zw,ro), px=d0/uPx; vec3 P=vec3(rt.x+lean.x*L*t*t,y+L*t*(1.-.7*t*dot(lean,lean)),rt.y+lean.y*L*t*t), V=normalize(uCam-P);
  vec3 ax=normalize(vec3(lean.x,.9,lean.y)+V*.75), r=normalize(cross(ax,vec3(.3,.1,1.))), q=cross(ax,r); float S=max(.0128*mix(.8,1.25,fract(sd*17.+aB.x)),px*1.10)*g;
  if(aB.w<.5) P+=normalize(cross(vec3(0.,1.,0.),V))*position.x*max(.0022,px*.35); else P+=(r*position.x+q*position.y+ax*position.z)*S;
  float k=iD.z*.62+.19+(fract(sd*7.7+aB.x*.13)-.5)*.62; vec3 al=aB.w<.5?vec3(.20,.28,.13):aB.w<1.5?mix(mix(vec3(.74,.78,.80),vec3(.74,.64,.27),smoothstep(.55,.58,k)),vec3(.50,.45,.76),smoothstep(.40,.37,k))*(aB.w>1.2?.70:1.04):vec3(.58,.46,.17);
  vC=shown(al*(uSunL*uSun*iC.z*(max(dot(ax,uSunDir),0.)*.7+.30+pow(max(dot(-V,uSunDir),0.),3.)*.4)*.62+uSkyL*uAmb*(.4+.6*iC.w)*.42),P); gl_Position=projectionMatrix*viewMatrix*vec4(P,1.); }`;
const FILL = `precision highp float; in vec3 vC; out vec4 o; void main(){ o=vec4(vC,1.); }`;

/* 一叢草：每片葉子的角度、離中心多遠、長度、彎度。細中粗三種用同一組葉子（只差幾節），葉子照「誰先消失」的倒序排，畫幾片就取前面幾片，換的時候不會跳 */
function tuft(blades, ts, ear = 0) {
  const R = rnd(77 + ear), W = ear ? [.40, .32, .26, .80, 1, 0] : ts.map(t => (.55 + .45 * ss(0, .28, t)) * Math.sqrt(1 - t)), B = [], p = [], b = [], c = [], rk = [], ix = [];
  for (let i = 0; i < blades; i++) { const f = (i + .5) / blades, an = i * 2.39996 + R() * .8, rr = ear ? .1 + .5 * R() : .05 + .50 * Math.sqrt(f), len = ear ? .78 + .42 * R() : mix(1, .52, f * R() + (1 - f) * .15), bend = ear ? .16 + .30 * R() : mix(.28, 1.45, f) * (.7 + .6 * R()), w = ear ? .0042 : .0050 + .0036 * R(), off = (R() - .5) * 1.4; B.push([(i * 7 + 3) % blades, an, rr, len, bend, w, off, R()]); }
  B.sort((a, b) => a[0] - b[0]).forEach(([r, an, rr, len, bend, w, off, ph]) => { const o = p.length / 3; ts.forEach((t, k) => { const tip = k === ts.length - 1; for (const s of tip ? [0] : [-1, 1]) { p.push(s, t, tip ? 0 : W[k]); b.push(an, rr, len, bend); c.push(w, off, ph, ear); rk.push(r); } });
    for (let k = 0; k < ts.length - 2; k++) { const a = o + k * 2; ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } const a = o + (ts.length - 2) * 2; ix.push(a, a + 1, a + 2); });
  return { at: { position: [p, 3], aB: [b, 4], aC: [c, 4], aR: [rk, 1] }, ix, per: ix.length / blades };
}
function bloom() {
  const p = [], b = [], ix = []; [[0, 1.18, 1], [1.3, 1.0, .9], [2.6, .9, .8], [3.8, 1.08, .95], [5.1, .82, .75]].forEach(([an, len, k]) => {
    let o = p.length / 3; for (const t of [0, 1]) for (const s of [-1, 1]) { p.push(s, 0, 0); b.push(an, len, t, 0); } ix.push(o, o + 1, o + 2, o + 2, o + 1, o + 3);
    o = p.length / 3; p.push(0, 0, 0); b.push(an, len, 1, 2); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832 + an, r = (i & 1 ? .90 : 1.03) * k; p.push(Math.cos(a) * r, Math.sin(a) * r, i & 1 ? .10 : .26); b.push(an, len, 1, i & 1 ? 1.4 : 1); ix.push(o, o + 1 + i, o + 1 + (i + 1) % 10); }
  });
  return { at: { position: [p, 3], aB: [b, 4] }, ix, per: ix.length };
}

/* 2026-12-29:以前一格草下一個指令(一格畫面五、六十個),光下指令就比畫草還久。現在把這一格看得到的草一叢一叢排成一條,一種草、一種遠近只下一個指令;
   畫的是同樣的幾叢、同樣的順序,畫面一點不差。鏡頭沒動就不用重排。STEP:多遠換一組(前兩組 4 節、中間兩組 3 節、最後 2 點) */
const STEP = [4.6, 6.5, 12, 15.5, 19], LOD = [0, 0, 1, 1, 1, 2];      /* 15.5 多分一組：那一段每叢要畫的葉子少，分開才不會跟著近的那組多送 */
async function createGrass(ctx) {
  const got = r => { if (!r.ok) throw Error(r.status + " " + r.url); return r; }, { tier = "high", still = false, base, phone = false, camera, renderer } = ctx, low = tier === "low" || phone, mid = tier === "mid" && !low, at = base + "life/", share = phone ? .70 : low ? .40 : mid ? .68 : 1;
  const u = { ...U, ...GU, uLo: { value: new THREE.Vector3() }, uEx: { value: new THREE.Vector3() }, uZoom: { value: 1 }, uPx: { value: 900 }, uMin: { value: phone ? .80 : low ? .95 : mid ? .68 : .58 }, uGone: { value: 1 }, uShare: { value: 1 / share }, uSeg: { value: 16 }, uL: { value: new THREE.Vector4() }, uR: { value: new THREE.Vector4() } };
  const skin = k => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: HEAD + (k === "flower" ? FLOWER : BLADE), fragmentShader: FILL, uniforms: { ...u, uFar: { value: new THREE.Vector3(...FAR[k]) } }, side: THREE.DoubleSide }), skins = {}; for (const k in FAR) { skins[k] = skin(k); ctx.early?.(new THREE.Mesh(ctx.blank, skins[k])); }
  const [J, buf] = await Promise.all([grab(at + "grass.json").then(r => got(r).json()), grab(at + "grass.bin").then(r => got(r).arrayBuffer())]), n = J.n; u.uLo.value.set(...J.lo); u.uEx.value.set(...J.ex);
  if (buf.byteLength !== n * 20) throw Error("grass.bin 不完整");   /* 在這裡就喊停：頁面照樣開，只是沒有草 */
  // 近岸大石的右緣加寬，將交疊的草根移至旁邊的坡面。僅修正這份草地資料，載入時做一次。
  const roots = new Uint16Array(buf, 0, n * 4);
  for (const [id, x, y, z, dx, dy] of [
    [7908, 44522, 8519, 23603, 127, 426],
    [7944, 44541, 8732, 23643, 95, 266],
    [7969, 44239, 7523, 23823, 211, 785]
  ]) {
    const i = id * 4;
    if (roots[i] === x && roots[i+1] === y && roots[i+2] === z) {
      roots[i] += dx;
      roots[i+1] += dy;
    }
  }
  const GRASS = [tuft(17, [0, .36, .70, 1]), tuft(17, [0, .60, 1]), tuft(17, [0, 1])], SHAPE = { grass: GRASS, ledge: GRASS, stalk: [tuft(4, [0, .5, .78, .85, .92, 1], 1)], flower: [bloom()] }, gl = renderer.getContext();
  /* 每一叢:位置、大小(8 位元組)＋其他(12 位元組)接成一條;bits 是「路上哪幾段看得到它」,spot 是站在哪裡、多大(挑掉畫面左右兩邊以外的) */
  const all = new Uint32Array(n * 5), bits = new Uint16Array(n), spot = new Float32Array(n * 4); { const A = new Uint32Array(buf, 0, n * 2), B = new Uint32Array(buf, n * 8, n * 3), by = new Uint8Array(buf, n * 8), e = J.ex, o = J.lo; for (let i = 0; i < n; i++) { all[i * 5] = A[i * 2]; all[i * 5 + 1] = A[i * 2 + 1]; for (let k = 0; k < 3; k++) all[i * 5 + 2 + k] = B[i * 3 + k]; bits[i] = by[i * 12 + 10] | by[i * 12 + 11] << 8; const x = o[0] + roots[i * 4] / 65535 * e[0], y = o[1] + roots[i * 4 + 1] / 65535 * e[1], z = o[2] + roots[i * 4 + 2] / 65535 * e[2]; spot[i * 4] = x; spot[i * 4 + 1] = tallAt(x, y, z); spot[i * 4 + 2] = z; spot[i * 4 + 3] = roots[i * 4 + 3] / 65535 * 1.35 + .02; } }
  let card = null; const made = [], own = b => (made.push(b), b), stage = new Uint32Array(n * 5);
  function load() {
    const put = (t, d) => { const b = own(gl.createBuffer()); gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); return b; }; gl.bindVertexArray(null); card = new Map();
    for (const l of Object.values(SHAPE)) for (const q of l) if (!card.has(q)) card.set(q, { at: ["position", "aB", "aC", "aR"].map((k, i) => q.at[k] && [i, q.at[k][1], put(gl.ARRAY_BUFFER, new Float32Array(q.at[k][0]))]).filter(Boolean), ix: put(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(q.ix)) });
  }
  /* 一組:一種草、一段遠近。緩衝不夠大才換大的 */
  function state(b) { card || load(); if (b.vao) gl.deleteVertexArray(b.vao); const v = b.vao = gl.createVertexArray(), q = card.get(b.shape); gl.bindVertexArray(v); for (const [i, size, d] of q.at) { gl.bindBuffer(gl.ARRAY_BUFFER, d); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, gl.FLOAT, false, 0, 0); }
    gl.bindBuffer(gl.ARRAY_BUFFER, b.data); for (const [i, type, off] of [[4, gl.UNSIGNED_SHORT, 0], [5, gl.UNSIGNED_BYTE, 8], [6, gl.UNSIGNED_BYTE, 12], [7, gl.UNSIGNED_BYTE, 16]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, type, true, 20, off); gl.vertexAttribDivisor(i, 1); }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, q.ix); gl.bindVertexArray(null); }
  function send(b) { if (!b.count) return; const grow = b.count > b.room; if (grow) { b.room = Math.min(n, Math.max(256, b.count * 1.6 | 0)); b.data ||= own(gl.createBuffer()); } gl.bindBuffer(gl.ARRAY_BUFFER, b.data); if (grow) { gl.bufferData(gl.ARRAY_BUFFER, b.room * 20, gl.DYNAMIC_DRAW); } gl.bufferSubData(gl.ARRAY_BUFFER, 0, stage, 0, b.count * 5); if (grow && !b.vao) { const was = gl.getParameter(gl.VERTEX_ARRAY_BINDING); state(b); gl.bindVertexArray(was); } }
  const g = new THREE.Group(), kinds = {}; g.name = "grass"; if (still) GU.uWind.value = 0;
  const none = new THREE.BufferGeometry(); none.setAttribute("position", new THREE.BufferAttribute(new Float32Array(9), 3)); none.setDrawRange(0, 0);
  for (const k of J.kinds) { const e = new THREE.Mesh(none, skins[k]), l = SHAPE[k], bins = l.length > 1 ? LOD.map(i => ({ shape: l[i], cells: [], count: 0, idx: 0, room: 0, data: null, vao: null })) : [{ shape: l[0], cells: [], count: 0, idx: 0, room: 0, data: null, vao: null }];
    e.frustumCulled = e.matrixAutoUpdate = false; e.renderOrder = -1;   /* 草最先畫：被草遮住的岩石就不用算了（岩石的算法貴得多） */ e.layers.set(1); e.onAfterRender = () => { const was = gl.getParameter(gl.VERTEX_ARRAY_BINDING); for (const b of bins) if (b.count) { gl.bindVertexArray(b.vao); gl.drawElementsInstanced(gl.TRIANGLES, b.idx, gl.UNSIGNED_SHORT, 0, b.count); } gl.bindVertexArray(was); }; g.add(e); kinds[k] = { e, bins, mask: k !== "flower" }; }
  const seen = (k, i, c) => { if (J.kinds[k] === "flower") return 65535; let m = 0; for (const e = i + c; i < e; i++) m |= bits[i]; return m; };   /* 這一格的草在路上哪幾段看得到 */
  const cells = J.cells.map(([k, i0, c, x0, y0, z0, x1, y1, z1, a, b]) => ({ kind: J.kinds[k], i0, idx: 0, count: 0, distance: 0, bits: seen(k, i0, c), m: Math.max(1, Math.round(c * share)), lo: [x0, y0, z0], hi: [x1, y1, z1], a, b, box: new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1)) }));
  camera.layers.enable(1); const fr = new THREE.Frustum(), pm = new THREE.Matrix4(), size = new THREE.Vector2(), FQ = phone ? .80 : low ? .62 : mid ? .82 : 1, stats = { draws: 0, tris: 0, clumps: 0 };
  /* 看得見表（2027-01-02）：鏡頭的路固定，每走一公尺，哪幾叢草真的會露出來（其他的被石頭或前面的草整叢擋住）先算好了，不露出來的不送進顯示卡。
     先等 world.js 確認過路線和地形對得上（ctx.seen）才用；表頭的記號和這份草不一樣就不用。?see=0＝不用表。重算：docs/內頁-效能-0102/tools */
  const SEE = { on: !/[?&]g?see=0\b/.test(location.search), tab: [] }, rank = new Float32Array(n); for (let i = 0; i < n; i++) rank[i] = (all[i * 5 + 3] & 255) / 255 / share;
  async function seeLoad(id) { SEE.tab[id] = null; try { const r = await fetch(new URL("./see-grass-" + (id ? "tall" : "wide") + ".bin?v=1", import.meta.url)); if (!r.ok) return; const buf = await r.arrayBuffer(), d = new Uint8Array(buf), last = d[0]; let mark = 0; for (let i = 0; i < n; i++) mark = mark * 31 + bits[i] >>> 0; if ((d[1] | d[2] << 8) !== n || new Uint32Array(buf, 4, 1)[0] !== mark) return;
    const words = n + 31 >> 5, rows = new Uint32Array((last + 2) * words); let at = 8 + (n + 1 >> 1); for (let i = 0; i < n; i++) for (let k = d[8 + (i >> 1)] >> (i & 1) * 4 & 15; k > 0; k--) { const a = d[at++], b = d[at++]; for (let j = a; j <= b; j++) rows[j * words + (i >> 5)] |= 1 << (i & 31); } SEE.tab[id] = { last, words, rows, at: -1, list: cells.map(c => new Uint16Array(c.m)), len: new Uint16Array(cells.length) }; } catch { } }
  /* 這一公尺：每一格草裡露得出來的是哪幾叢（走到下一公尺才重排；最後一列是空的） */
  function seeRow(T, row) { if (T.at === row) return; T.at = row; const w = row * T.words, R = T.rows; cells.forEach((c, k) => { const L = T.list[k]; let o = 0; for (let i = c.i0, e = i + c.m; i < e; i++) if (R[w + (i >> 5)] >>> (i & 31) & 1) L[o++] = i; T.len[k] = o; }); }
  const closestGrass = (a,b) => a.distance-b.distance, last = new Float64Array(20).fill(NaN);
  /* 2027-01-02 走動的時候不用每一格都重排：挑的時候範圍放寬一點（位置 SLACK 公尺、轉向一度），鏡頭還沒走出這個範圍就用同一份。
     多送的那幾叢在著色器裡長度是零、或在畫面外，畫出來一樣；停下來那一格再照當下的位置精準排一次 */
  const SLACK = .5, had = { ok: false, slack: 0, x: 0, y: 0, z: 0, zoom: 1, seg: -1, row: -1, T: null, gone: 1, flags: 0, p: 0, e: new Float64Array(6), P: new Float64Array(4) }, pw = new THREE.Matrix4(), fw = new THREE.Frustum();
  function still_(f, z, seg, row, T, gone, flags, same) {
    const h = had, a = camera.matrixWorld.elements, P = camera.projectionMatrix.elements; if (!h.ok || h.T !== T || h.row !== row || h.seg !== seg || h.gone !== gone || h.flags !== flags) return false; if (same && !h.slack) return true; if (same) return false;
    const dx = a[12] - h.x, dy = a[13] - h.y, dz = a[14] - h.z, e = h.e; return h.slack > 0 && dx * dx + dy * dy + dz * dz <= h.slack * h.slack && Math.abs(z / h.zoom - 1) < .008 && Math.abs(f.p - h.p) < .003 && Math.abs(a[8] - e[0]) + Math.abs(a[9] - e[1]) + Math.abs(a[10] - e[2]) < .018 && Math.abs(a[0] - e[3]) + Math.abs(a[1] - e[4]) + Math.abs(a[2] - e[5]) < .018 && Math.abs(P[0] / h.P[0] - 1) + Math.abs(P[5] / h.P[1] - 1) + Math.abs(P[8] - h.P[2]) + Math.abs(P[9] - h.P[3]) < .004;
  }
  function note(f, z, seg, row, T, gone, flags, slack) { const h = had, a = camera.matrixWorld.elements, P = camera.projectionMatrix.elements; h.ok = true; h.slack = slack; h.x = a[12]; h.y = a[13]; h.z = a[14]; h.zoom = z; h.seg = seg; h.row = row; h.T = T; h.gone = gone; h.flags = flags; h.p = f.p; for (let i = 0; i < 3; i++) { h.e[i] = a[8 + i]; h.e[3 + i] = a[i]; } h.P[0] = P[0]; h.P[1] = P[5]; h.P[2] = P[8]; h.P[3] = P[9]; }
  const gone = p => 1 - ss(.432, .470, p);
  function update(f) {
    const fly = f.air >= 0, G0 = gone(f.p); u.uGone.value = fly ? mix(gone(f.from), G0, ss(.12, .72, f.air)) : G0; g.visible = u.uGone.value > .004 && !(f.pose?.u > CAPE.away); if (!g.visible) return;   /* 從空中飛走：草留在原地，飛遠了才慢慢收掉 */
    renderer.getDrawingBufferSize(size); const px = size.y / (2 * Math.tan(camera.fov * Math.PI / 360)), z = u.uZoom.value = 922.6 / (px / renderer.getPixelRatio()) / FQ * (phone ? 1 - .5 * ss(.374, .392, f.p) * (1 - ss(.426, .44, f.p)) : 1), X = camera.position.x, Y = camera.position.y, Z = camera.position.z; u.uPx.value = px;
    const E = pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements, open = f.pose?.u > CAPE.open, seg = u.uSeg.value = fly || open || f.explore ? 16 : Math.max(0, Math.min(15, Math.floor(f.p / .03)));
    let same = last[16] === z && last[17] === seg && last[18] === f.p; for (let i = 0; i < 16; i++) { if (last[i] !== E[i]) { same = false; last[i] = E[i]; } } last[16] = z; last[17] = seg; last[18] = f.p;
    const id = f.w < f.h ? 1 : 0, T = SEE.on && ctx.seen?.[id] && !fly && !f.explore && f.pose ? SEE.tab[id] : null, row = T ? Math.max(0, Math.min(T.last + 1, Math.floor(f.pose.u))) : -1; if (T === undefined) seeLoad(id); const Gone = u.uGone.value, flags = (fly ? 1 : 0) | (open ? 2 : 0) | (f.explore ? 4 : 0) | id * 8;
    if (same && had.ok && !had.slack && still_(f, z, seg, row, T, Gone, flags, true)) return;
    fr.setFromProjectionMatrix(pm);
    for (let k=0;k<2;k++) {
      const w=fr.planes[k], q=k===0 ? u.uR.value : u.uL.value;
      q.set(w.normal.x,w.normal.y,w.normal.z,w.constant);
    }
    if (still_(f, z, seg, row, T, Gone, flags, same)) return; const more = same ? 0 : SLACK; note(f, z, seg, row, T, Gone, flags, more); if (T) seeRow(T, row);
    if (more) { pw.copy(camera.projectionMatrix); const e = pw.elements, x = 1 / e[0], y = 1 / e[5]; e[0] = 1 / (x + .034 * (1 + x * x)); e[5] = 1 / (y + .034 * (1 + y * y)); fw.setFromProjectionMatrix(pw.multiply(camera.matrixWorldInverse)); for (let k = 0; k < 6; k++) fw.planes[k].constant += more + (k > 3 ? 1 : 0); } else fw.copy(fr);
    const ZN = z * .99, slip = more ? .004 : 0; stats.draws = stats.tris = stats.clumps = 0; for (const k in kinds) for (const b of kinds[k].bins) { b.cells.length = 0; b.count = b.idx = 0; }
    for (let ci = 0; ci < cells.length; ci++) { const c = cells[ci]; if (T && !T.len[ci] || c.hi[2] < CAPE.gone + 2 || !fly && !open && (f.p + slip < c.a || f.p - slip > c.b) || seg < 16 && !(c.bits >> seg & 1)) continue; const dx = Math.max(c.lo[0] - X, 0, X - c.hi[0]), dy = Math.max(c.lo[1] - Y, 0, Y - c.hi[1]), dz = Math.max(c.lo[2] - Z, 0, Z - c.hi[2]), q0 = Math.sqrt(dx * dx + dy * dy + dz * dz), q = q0 * z, qn = more ? Math.max(0, q0 - more) * ZN : q, k = keep(qn, FAR[c.kind]); if (k <= 0 || !fw.intersectsBox(c.box)) continue;
      const { bins } = kinds[c.kind], blade = bins.length > 1; let i = 0; if (blade) while (i < STEP.length && q >= STEP[i]) i++; const b = bins[i]; c.ci = ci; c.distance = q; c.count = Math.min(c.m, Math.ceil(c.m * k * 1.17 + 1)); b.idx = Math.max(b.idx, blade ? Math.min(17, Math.ceil(blades(qn))) * b.shape.per : b.shape.ix.length); b.cells.push(c); }
    const l = fw.planes[1], r = fw.planes[0], lx = l.normal.x, ly = l.normal.y, lz = l.normal.z, lw = l.constant, rx = r.normal.x, ry = r.normal.y, rz = r.normal.z, rw = r.constant;
    for (const k in kinds) { const { e, bins, mask } = kinds[k], pick = mask && seg < 16; let any = false; for (const b of bins) { if (!b.cells.length) continue; b.cells.length > 1 && b.cells.sort(closestGrass);   /* 近的先畫 */ let o = 0; for (const c of b.cells) { const L = T && T.list[c.ci], end = c.i0 + c.count, far0 = FAR[c.kind]; for (let h = 0, e = L ? T.len[c.ci] : c.count; h < e; h++) { const i = L ? L[h] : c.i0 + h; if (i >= end) break; if (pick && !(bits[i] >> seg & 1)) continue; const j = i * 4, x = spot[j], y = spot[j + 1], w = spot[j + 2], far = -spot[j + 3]; if (lx * x + ly * y + lz * w + lw < far || rx * x + ry * y + rz * w + rw < far) continue;
      const ax = x - X, ay = y - Y, aw = w - Z, far1 = more ? (Math.sqrt(ax * ax + ay * ay + aw * aw) - more) * ZN : Math.sqrt((ax * ax + ay * ay + aw * aw) * z * z); if (far1 > far0[0] && (keep(far1, far0) * 1.16 - rank[i]) * Gone <= .00016) continue;      /* 著色器裡長度也是零的那幾叢：在這裡就不送 */ const a = i * 5; stage[o] = all[a]; stage[o + 1] = all[a + 1]; stage[o + 2] = all[a + 2]; stage[o + 3] = all[a + 3]; stage[o + 4] = all[a + 4]; o += 5; } } b.count = o / 5; send(b); if (b.count) { any = true; stats.draws++; stats.clumps += b.count; stats.tris += b.count * b.idx / 3; } } e.visible = any; }
  }
  /* 亮出來以前,每一種草都先畫一叢(engine.js 畫在兩點大的小圖上):第一次走到花旁邊才不會頓 */
  function prime() { last.fill(NaN); had.ok = false; u.uSeg.value = 16; g.visible = true; for (const k in kinds) { const c = cells.find(c => c.kind === k), { e, bins } = kinds[k]; for (const b of bins) { if (b.count || !c) continue; for (let i = 0; i < 5; i++) stage[i] = all[c.i0 * 5 + i]; b.count = 1; b.idx = b.shape.ix.length; send(b); } e.visible = true; } }
  return { object: g, ready: Promise.resolve(), uniforms: u, cells, stats, bits, update, prime, dispose() { for (const b of made) gl.deleteBuffer(b); for (const k in kinds) { for (const b of kinds[k].bins) b.vao && gl.deleteVertexArray(b.vao); kinds[k].e.material.dispose(); } none.dispose(); } };
}
export { SKYLIGHT, SUNLIGHT, TONE, GU, createGrass };
