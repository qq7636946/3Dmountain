/* 圖示的波紋（2026-12-25）：每個圖示底下有幾圈很細的圓往外散，平貼在地上，鏡頭壓低就跟著變扁。
   最後直接畫在完成的畫面上，所以線是清楚的，不會被四周模糊吃掉；五個圖示一次畫完，不多畫一格。?ripple=0 可以關掉 */
import * as THREE from "three";
import { PASSES } from "./land.js";

const N = 5;
/* uAt：圖示的位置、最外圈多大（CSS 點）；uLook：亮度、從第幾拍開始、多強調、第一圈從多大開始；uTag：名字在圖示的哪裡（中心 x y、半寬、半高，CSS 點） */
const VS = /* glsl */`in vec3 position; uniform mat4 projectionMatrix,viewMatrix; uniform vec4 uAt[${N}],uLook[${N}],uTag[${N}]; uniform float uPx; uniform vec2 uRes; out vec2 q; out vec3 P; flat out vec4 k,tag; flat out vec2 mid;
void main(){ vec4 at=uAt[gl_InstanceID], e=viewMatrix*vec4(at.xyz,1.), c=projectionMatrix*e; k=uLook[gl_InstanceID]; tag=uTag[gl_InstanceID]; mid=(c.xy/max(c.w,.01)*.5+.5)*uRes; q=position.xy*1.06; P=at.xyz+vec3(q.x,0.,q.y)*at.w*uPx*max(.1,-e.z); gl_Position=projectionMatrix*viewMatrix*vec4(P,1.); }`;
const FS = /* glsl */`precision highp float; in vec2 q; in vec3 P; flat in vec4 k,tag; flat in vec2 mid; out vec4 C; uniform float uT,uWide,uRings,uHeadA; uniform vec3 uInk,uAcc,uCam; uniform vec2 uRes; uniform vec4 uHead; uniform sampler2D uMain;
float away(vec2 o,vec4 b,float w){ return smoothstep(0.,w,length(max(abs(o-b.xy)-b.zw,0.))); }
void main(){ float r=length(q), fw=max(length(vec2(dFdx(r),dFdy(r))),1e-5); if(r>1.05||k.x<.003) discard; float w=max(.55,.74*uWide), line=0., soft=0., dark=0.;
  for(float i=0.;i<uRings;i++){ float t=fract(uT+k.y+i/uRings), s=1.-t, R=mix(k.w,1.,1.-s*sqrt(s)), a=smoothstep(0.,.12,t)*sqrt(s)*mix(1.,s,.55), e=(r-R)/fw;
    line=max(line,a*(1.-smoothstep(w-.5,w+.6,abs(e)))); dark=max(dark,a*(1.-smoothstep(w,w*4.+1.,abs(e)))); soft+=a*step(e,0.)*exp((r-R)*9.); }
  float hush=1.; if(tag.z>0.){ vec2 o=(gl_FragCoord.xy-mid)/uWide; o.y=-o.y; hush=mix(.26,1.,away(o,tag,9.)); } if(uHeadA>.01) hush*=mix(1.,mix(.10,1.,away(vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)/uWide,uHead,14.)),uHeadA);   /* 碰到名字、大標題就淡掉，線不會從字後面穿過去 */
  hush*=mix(1.,.30,smoothstep(.8,2.8,distance(uCam,P)-texture(uMain,gl_FragCoord.xy/uRes).a));   /* 前面有山擋住的地方淡一點，圈才像真的躺在水上（畫面的第四格存著離鏡頭多遠） */
  line*=k.x*.92*hush; soft*=k.x*.11*hush; dark*=k.x*.24*hush; vec3 ink=mix(uInk,uAcc,k.z); float a=min(1.,line+soft*(1.-line)); C=vec4(ink*a,1.-(1.-a)*(1.-dark)); }`;

export function createRipple(renderer, places, less, main) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = N;
  const v4 = () => ({ value: Array.from({ length: N }, () => new THREE.Vector4()) }), u = { uAt: v4(), uLook: v4(), uTag: v4(), uPx: { value: .001 }, uRes: { value: new THREE.Vector2(1, 1) }, uT: { value: 0 }, uWide: { value: 1 }, uRings: { value: less ? 1 : 3 }, uHead: { value: new THREE.Vector4() }, uHeadA: { value: 0 }, uCam: { value: new THREE.Vector3() }, uMain: { value: main }, uInk: { value: new THREE.Vector3(.94, .985, 1) }, uAcc: { value: new THREE.Vector3(.66, .90, .97) } };
  const m = new THREE.Mesh(g, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: FS, uniforms: u, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })), scene = new THREE.Scene(); m.frustumCulled = false; scene.matrixWorldAutoUpdate = false; scene.add(m); PASSES.push(scene);
  const A = places.slice(0, N).map((p, i) => ({ p, a: 0, on: 0, k: 1, hub: i === 0 })), near = (dt, k) => 1 - Math.exp(-dt * k); let ph = less ? .42 : 0;   /* 少一點動畫的人：只有一圈，不會動 */
  /* look(id, tag) → 圖示現在多大（0＝收起來了），順便填名字的位置；head＝大標題佔的框；v＝面板的數值；warm＝先畫一次看不見的，讓顯示卡準備好 */
  return { u, get alive() { return A.some(s => s.a > .003); }, draw(dt, cam, W, H, v, look, head, focus, hover, warm) {
    if (!less) ph = (ph + dt * v.rippleSpeed / 5.4) % 1; let live = warm; const e = cam.position, small = W <= 760;
    A.forEach((s, i) => { const y = s.p.y * v.relief, k = v.ripple > .001 ? look(s.p.id, u.uTag.value[i]) : 0, up = s.p.id === focus || s.p.id === hover, goal = k > 0 ? (up ? 1.15 : focus ? .7 : .92) * v.ripple : 0; if (k > 0) s.k = s.a > .003 ? s.k + (k - s.k) * near(dt, 8) : k; s.a += (goal - s.a) * near(dt, goal ? 5 : 12); s.on += ((up ? 1 : 0) - s.on) * near(dt, 5); if (s.a > .003) live = true; else s.a = goal ? s.a : 0;
      const R = v.rippleSize * (small ? .62 : 1) * s.k * (1 + .3 * s.on) * (s.hub ? 1.1 : 1), tilt = (e.y - y) / Math.hypot(e.x - s.p.x, e.y - y, e.z - s.p.z), flat = Math.max(.2, tilt);   /* tilt：從這個角度看，圓有多扁；第一圈要扁了以後還在圖示外面；貼著水面看會變成一條線，就不畫 */
      u.uAt.value[i].set(s.p.x, y, s.p.z, R); u.uLook.value[i].set(warm ? 0 : s.a * Math.min(1, Math.max(0, (tilt - .04) / .06)), less ? 0 : i * .137, s.on * .8, Math.min(.68, (s.hub ? 24 : 19) * (1 + .26 * s.on) * s.k / flat / R)); });
    if (head) u.uHead.value.set((head[0] + head[2]) / 2, (head[1] + head[3]) / 2, (head[2] - head[0]) / 2 - 18, (head[3] - head[1]) / 2 - 33); u.uHeadA.value += ((head ? 1 : 0) - u.uHeadA.value) * near(dt, 6);
    if (!live) return; const c = renderer.domElement; u.uCam.value.copy(e); u.uT.value = ph; u.uPx.value = 2 * Math.tan(cam.fov * Math.PI / 360) / H; u.uWide.value = c.width / W; u.uRes.value.set(c.width, c.height);
    const clear = renderer.autoClear; renderer.autoClear = false; renderer.setRenderTarget(null); renderer.render(scene, cam); renderer.autoClear = clear; } };
}
