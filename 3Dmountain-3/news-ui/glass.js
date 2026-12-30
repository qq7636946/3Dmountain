/* news · 玻璃（2026-12-29）：一片正常的透明玻璃。圓角、薄、四邊切一道乾淨的斜面，照片夾在背面。
   作法：視線在玻璃裡真的走一段：先折進去，走到背面看到照片或後面的海，碰到側面就鏡射回來。所以斜面裡看得到照片的倒影，側面越長越偏水藍，沒有貼上去的假邊。
   對外：createGlass → { size, card(i, {photo}), before(海的圖), draw… }。尺寸單位和舊版的卡片一樣。 */
import * as THREE from 'three';

export const LOOK = { ior: 1.50, spread: .035, tint: 1.0, gloss: 1.0, sheen: 1.0, line: .55, print: 1.0, shade: .46, rim: .55, halo: .26, shadow: .46 };
const RAD = .235, BEV = .074, D = .170, MARGIN = .066, E = .0085;   /* 圓角、斜面寬、厚、照片離邊、稜線的圓 */

/* 一圈一圈疊出來的板子：正面 → 稜線 → 斜面 → 稜線 → 側面 → 背面的小斜面 → 背面 */
function slab(w, h) {
  const out = [], seg = 16; for (let c = 0; c < 4; c++) { const sx = c === 0 || c === 3 ? 1 : -1, sy = c < 2 ? 1 : -1; for (let i = 0; i <= seg; i++) { const a = (c + i / seg) * Math.PI / 2; out.push([sx * (w / 2 - RAD), sy * (h / 2 - RAD), Math.cos(a), Math.sin(a)]); } }
  const q = Math.SQRT1_2, z = D / 2, bb = .028, rows = [ /* 往內縮多少、z、法線往外、法線 z、稜線 */
    [BEV + E, z, 0, 1, 0], [BEV - E, z - E * .7, q, q, 0], [E, z - BEV + E, q, q, 0], [0, z - BEV - E, 1, 0, 0], [0, -z + bb, 1, 0, 0], [bb * .3, -z + bb * .3, q, -q, 0], [bb, -z, 0, -1, 0]];
  const pos = [], nor = [], ed = [], ix = [], n = out.length, put = (o, r) => { const k = RAD - r[0]; pos.push(o[0] + o[2] * k, o[1] + o[3] * k, r[1]); nor.push(o[2] * r[2], o[3] * r[2], r[3]); };
  rows.forEach((r, j) => { for (const o of out) { put(o, r); ed.push(j); } }); for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; ix.push(a, a + n, b, b, a + n, b + n); }
  for (const s of [1, -1]) { const m = pos.length / 3; pos.push(0, 0, s * z); nor.push(0, 0, s); ed.push(s > 0 ? 0 : 6); const from = s > 0 ? 0 : (rows.length - 1) * n; for (let i = 0; i < n; i++) { const a = from + i, b = from + (i + 1) % n; s > 0 ? ix.push(m, a, b) : ix.push(m, b, a); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aRow', new THREE.Float32BufferAttribute(ed, 1)); g.setIndex(ix); return g;
}

export async function createGlass({ renderer, view }) {
  const W = view.upright ? 3.168 : 3.936, H = view.upright ? 3.706 : 2.611, geo = slab(W, H), u = v => ({ value: v });
  const S = { tBack: u(null), tSoft: u(null), uRes: u(new THREE.Vector2(1, 1)), uT: u(0), uLook: u(new THREE.Vector4()), uLook2: u(new THREE.Vector4()), uGlow: u(new THREE.Vector2()) };
  const COMMON = /* glsl */`precision highp float; const vec3 H=vec3(${(W / 2).toFixed(4)},${(H / 2).toFixed(4)},${(D / 2).toFixed(4)}); const float RAD=${RAD.toFixed(3)}, MARGIN=${MARGIN.toFixed(3)};
    uniform sampler2D tPhoto, tBack, tSoft; uniform vec2 uFit, uRes; uniform float uHas, uEnter, uHover, uFocus, uOpen, uT; uniform vec4 uLook, uLook2; uniform vec2 uGlow;
    float sd(vec2 p){ vec2 q=abs(p)-H.xy+RAD; return length(max(q,0.))+min(max(q.x,q.y),0.)-RAD; }`;
  const VERT = /* glsl */`attribute float aRow; uniform vec3 uEye; centroid varying vec3 vP, vN, vE; centroid varying float vRow;
    void main(){ vP=position; vN=normal; vE=position-uEye; vRow=aRow; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }`;
  const FRAG = /* glsl */`${COMMON} uniform mat3 uTurn; centroid varying vec3 vP, vN, vE; centroid varying float vRow; const vec3 LUM=vec3(.2126,.7152,.0722);
    vec3 lin(vec3 c){ return c*c*(.305*c+.695); }
    vec3 back(vec2 s){ return lin(texture2D(tBack,clamp(s,.002,.998)).rgb); }
    vec3 soft(vec2 s){ return lin(texture2D(tSoft,clamp(s,.004,.996)).rgb); }
    float fold(float x,float h,inout float n){ float k=(x+h)/(2.*h), f=floor(k); n+=abs(f); float m=mod(f,2.), r=k-f; return (mix(r,1.-r,m)*2.-1.)*h; }   /* 碰到側面就鏡射 */
    /* 照片：整張縮在板子裡，邊緣乾淨 */
    vec4 print(vec2 p,float blur){ float d=sd(p)+MARGIN, aa=max(fwidth(d),.0015); vec2 q=p/(2.*(H.xy-MARGIN)); vec3 c=texture2D(tPhoto,clamp(q*uFit*(.965-.025*uHover)+.5,.002,.998),blur).rgb; return vec4(c,uHas*smoothstep(aa,-aa,d)); }
    /* 玻璃會映到的光：天光、左上一扇大窗、右邊一道長窗、頭頂一片雲亮 */
    float pane(vec3 d,vec3 L,vec3 X,vec2 s,float e){ float k=dot(d,L); if(k<.05) return 0.; vec3 Y=cross(L,X); vec2 q=abs(vec2(dot(d,X),dot(d,Y))/k)-s; return smoothstep(e,-e,q.x)*smoothstep(e,-e,q.y); }
    vec3 env(vec3 d,float e){ vec3 c=mix(vec3(.012,.036,.066),vec3(.16,.29,.41),smoothstep(-.5,.6,d.y)); c+=vec3(.50,.66,.78)*smoothstep(.45,1.,d.y)*.9;
      float a=pane(d,normalize(vec3(-.62,.50,.60)),normalize(vec3(.70,0.,.72)),vec2(.42,.26),.05+e), b=pane(d,normalize(vec3(.90,.18,.40)),normalize(vec3(-.40,0.,.90)),vec2(.10,.62),.05+e), h=pane(d,normalize(vec3(.05,.97,.24)),vec3(1.,0.,0.),vec2(1.5,.22),.10+e);
      return c+vec3(.86,.96,1.)*(a*2.6+b*2.2+h*2.4); }
    void main(){
      vec3 N=normalize(vN), V=normalize(vE); vec2 s=gl_FragCoord.xy/uRes; vec3 dst=texture2D(tBack,s).rgb;
      float ndv=clamp(-dot(N,V),0.,1.), F=.04+.96*pow(1.-max(ndv,.24),5.), face=smoothstep(.9995,.99999,N.z);
      /* 1. 折進去，走到背面 */
      vec3 r=refract(V,N,1./uLook.x); r.z=min(r.z,-.045); float t=(vP.z+H.z)/-r.z, n=0.; vec2 raw=vP.xy+r.xy*t, p=vec2(fold(raw.x,H.x,n),fold(raw.y,H.y,n)); float len=t;
      /* 2. 後面的海：順著折彎的方向偏開，三色分一點點 */
      vec3 wr=uTurn*r, wv=uTurn*V; vec2 bend=(wr.xy-wv.xy)*vec2(uRes.y/uRes.x,1.)*mix(.17,.04,face); float sp=uLook.y*(1.-face);
      vec3 sea=vec3(back(s+bend*(1.-sp*3.)).r,back(s+bend).g,back(s+bend*(1.+sp*3.)).b); if(n>0.) sea=mix(sea,soft(s+bend),.6);
      /* 3. 夾在裡面的照片 */
      vec4 ph=print(p,n>0.?2.5:mix(.9,-.35,face)); float mean=clamp(dot(textureLod(tPhoto,vec2(.5),9.).rgb,LUM),.02,.8); vec3 pic=pow(max(ph.rgb,0.),vec3(clamp(log(.125)/log(mean),.86,1.42)))*uLook2.x; pic=mix(vec3(dot(pic,LUM)),pic,.93);
      vec2 q=p/H.xy; float dim=uLook2.y*(1.-uOpen)*mix(.80,1.,uFocus); pic*=1.-dim*exp(-dot(q*vec2(1.30,2.25),q*vec2(1.30,2.25)));            /* 字的後面靜一點 */
      float in_=-sd(p)-MARGIN; pic*=1.-.20*exp(-in_*9.); pic+=(soft(s)*.8+vec3(.02,.05,.07))*exp(-in_*15.)*.55*uLook2.z;                          /* 光從四邊滲進來 */
      vec3 col=mix(sea*.96+vec3(.002,.006,.009),pic,ph.a);
      /* 4. 玻璃自己的顏色：走得越長越藍綠；側面還有一點自己的亮 */
      col*=exp(-max(len-.12,0.)*vec3(.85,.26,.17)*uLook.z); float body=1.-face; col+=(vec3(.016,.050,.066)+soft(s)*vec3(.34,.42,.44))*body*uLook.z*smoothstep(.02,.9,len);
      /* 5. 表面的反光 */
      vec3 R=uTurn*reflect(V,N), sky=env(R,body*.04); float ripple=sin(vP.x*1.7+vP.y*1.1+uT*.42)+sin(vP.x*-.9+vP.y*2.3-uT*.31); sky*=1.+body*(.55*smoothstep(.6,1.9,ripple)-.12);   /* 水光沿著邊慢慢走 */ float graze=smoothstep(.02,.26,ndv), gl=F*uLook.w*mix(3.4,1.15,face)*mix(.25,1.,graze); col=col*(1.-gl*.5)+sky*gl;
      float k=dot(R.xy,vec2(.62,.50))-.155+.012*sin(vP.y*3.1+vP.x*1.7), win=smoothstep(-.006,.012,k)*smoothstep(.36,.02,k)*(1.-.55*smoothstep(.004,.0,abs(k-.075)-.010)); col+=vec3(.55,.76,.90)*win*face*.115*uLook2.w*(.65+.35*uFocus);   /* 正面斜斜的一片窗光 */
      /* 6. 稜線：兩面交會的地方磨圓了，接得到光 */
      float w1=abs(vRow-.5), w2=abs(vRow-2.5), ln=max(smoothstep(.5,.1,w1),smoothstep(.5,.1,w2)*.6*smoothstep(.30,.72,ndv)); col+=vec3(.62,.84,.96)*ln*uGlow.x*(.10+.55*clamp(dot(sky,LUM),0.,1.));
      col*=1.+.06*uHover; col=min(col,vec3(1.6)); col=mix(col,1.-exp(-col),smoothstep(.55,1.2,max(col.r,max(col.g,col.b))));
      gl_FragColor=vec4(mix(dst,pow(max(col,0.),vec3(1./2.2)),uEnter),1.); }`;
  /* 卡片底下：一層軟影子，和照片透到水氣裡的光 */
  const PAD = 1.7, under = new THREE.PlaneGeometry(W + PAD * 2, H + PAD * 2);
  const HALO = /* glsl */`${COMMON} varying vec2 vQ; void main(){ float d=sd(vQ), e=1.-smoothstep(${(PAD * .55).toFixed(2)},${PAD.toFixed(2)},max(abs(vQ.x)-H.x,abs(vQ.y)-H.y)); vec3 c=textureLod(tPhoto,clamp(vQ/(2.*H.xy)*uFit*.8+.5,.08,.92),6.5).rgb; float g=exp(-max(d,0.)*2.5)*e, dn=sd(vQ-vec2(.05,-.20)), sh=exp(-max(dn,0.)*max(dn,0.)*5.)*e;
      vec3 l=mix(pow(max(c,0.),vec3(1./2.2)),vec3(.42,.72,.92),.62)*g*uGlow.y*(1.+.35*uHover)*uHas; gl_FragColor=vec4(l*uEnter,sh*uLook2.z*uEnter); }`;
  const inv = new THREE.Matrix4(), cam = new THREE.Vector3(), halos = new THREE.Scene(); let eye = null;
  function card(i, { photo }) {
    const U = { ...S, tPhoto: u(photo || dot()), uHas: u(photo ? 1 : 0), uFit: u(new THREE.Vector2(1, 1)), uEnter: u(0), uHover: u(0), uFocus: u(0), uOpen: u(0), uEye: u(new THREE.Vector3()), uTurn: u(new THREE.Matrix3()) };
    if (photo) { const a = photo.image.width / photo.image.height, b = (W - 2 * MARGIN) / (H - 2 * MARGIN); U.uFit.value.set(Math.min(1, b / a), Math.min(1, a / b)); }
    const object = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG })); object.frustumCulled = false; object.matrixAutoUpdate = false;
    const halo = new THREE.Mesh(under, new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec2 vQ; void main(){ vQ=position.xy; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position.xy,-.25,1.); }', fragmentShader: HALO, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); halo.frustumCulled = false; halo.matrixAutoUpdate = false; halos.add(halo);
    return { object, set(o, camera) { U.uEnter.value = o.enter; U.uHover.value = o.hover; U.uFocus.value = o.focus; U.uOpen.value = o.open; halo.visible = object.visible; if (!object.visible) return; halo.matrix.copy(object.matrix); halo.matrixWorldNeedsUpdate = true; U.uTurn.value.setFromMatrix4(object.matrix); { const e = U.uTurn.value.elements, k = Math.hypot(e[0], e[1], e[2]) || 1; for (let j = 0; j < 9; j++) e[j] /= k; } U.uEye.value.copy(cam.setFromMatrixPosition(camera.matrixWorld)).applyMatrix4(inv.copy(object.matrix).invert()); }, hide() { halo.visible = false; } };
  }
  let none = null; const dot = () => { if (!none) { none = new THREE.DataTexture(new Uint8Array([40, 90, 130, 255]), 1, 1); none.colorSpace = THREE.SRGBColorSpace; none.needsUpdate = true; } return none; };
  function look() { const L = LOOK; S.uLook.value.set(L.ior, L.spread, L.tint, L.gloss * 1.35); S.uLook2.value.set(L.print, L.shade, L.shadow, L.sheen); S.uGlow.value.set(L.line, L.halo); } look();
  return { size: { w: W, h: H, d: D }, safe: { w: W * .84, h: H * .62 }, params: LOOK, halos, card, look, before(b, s) { S.tBack.value = b; S.tSoft.value = s; renderer.getDrawingBufferSize(S.uRes.value); }, update(dt, t) { S.uT.value = t; }, resize() { }, ready: Promise.resolve(), dispose() { geo.dispose(); under.dispose(); } };
}
