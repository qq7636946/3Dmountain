/* 海鷗(和 index3 同一套,2026-12-29) */
import * as THREE from "three";
import { U, LIGHT } from "./light.js";
import { landscape } from "./look.js";
import { BIRDS as ALL_BIRDS, fly } from "./flight.js";
import { SKYLIGHT, SUNLIGHT, TONE } from "./grass.js";

/* 2026-12-29 客戶：投資策略這一段「好像突然有個東西飛來」。出了峽谷到海面打開以前都不放 3D 海鷗（原本有一群會從鏡頭旁邊擦過去）。
   峽谷裡的照舊；WHY 海面上那一群在 index3/sea.js，也照舊 */
const BIRDS = ALL_BIRDS.filter(b => b.f.p[0] < .39 || b.f.p[0] > 1.8);
/* 海鷗（2026-12-26）：同一隻模型畫很多次，翅膀的動作先算好存成一張小表（拍一下 12 格＋滑翔 1 格），頂點自己去查。
   模型：Seagull by Dayvable（CC BY 4.0，頁尾已經標明），減到一千三百個三角形。怎麼飛在 flight.js */
const DAY_L = new THREE.Vector3(...SUNLIGHT), DAWN_L = new THREE.Vector3(2.419, 2.310, 2.177);   /* 兩個太陽各有多亮（bake/world.py 的燈 ÷ π）：山谷裡是晨光 */
const VS = `precision highp float; precision highp sampler2D; in vec2 uvw; uniform vec4 uB[__N__]; uniform mat4 viewMatrix, projectionMatrix; uniform sampler2D tP, tN; out vec3 P, N; out vec2 uv; out vec2 vA;
void main(){ int i=gl_VertexID, me=gl_InstanceID*3; vec4 iA=uB[me], iB=uB[me+1], iC=uB[me+2]; float f=iC.x*12.; int a=int(f), b=(a+1)%12; float k=fract(f), g=iC.y; vec3 p=mix(mix(texelFetch(tP,ivec2(i,a),0).xyz,texelFetch(tP,ivec2(i,b),0).xyz,k),texelFetch(tP,ivec2(i,12),0).xyz,g), n=mix(mix(texelFetch(tN,ivec2(i,a),0).xyz,texelFetch(tN,ivec2(i,b),0).xyz,k),texelFetch(tN,ivec2(i,12),0).xyz,g);
  vec3 s=sin(iB.xyz), c=cos(iB.xyz); mat3 R=mat3(c.x,0.,-s.x, 0.,1.,0., s.x,0.,c.x)*mat3(1.,0.,0., 0.,c.y,s.y, 0.,-s.y,c.y)*mat3(c.z,s.z,0., -s.z,c.z,0., 0.,0.,1.);
  P=iA.xyz+R*(p*iA.w); N=R*n; uv=uvw; vA=vec2(iB.w,iC.z); gl_Position=projectionMatrix*viewMatrix*vec4(P,1.); }`;
const FS = `precision highp float; in vec3 P, N; in vec2 uv; in vec2 vA; out vec4 o; uniform sampler2D map; uniform vec3 uSkyL, uSunL; ${LIGHT} ${TONE}
void main(){ vec3 c=texture(map,uv).rgb; c*=c*.82; { float hi=max(c.r,max(c.g,c.b)), lo=min(c.r,min(c.g,c.b)); c=mix(vec3(dot(c,vec3(.3,.6,.1))),c,.12+.88*smoothstep(.55,.8,(hi-lo)/max(hi,.01))); }   /* 羽毛要白，只有嘴是黃的 */
  { float r=distance(P,uCam), l=dot(c,vec3(.3,.6,.1)), want=mix(.1,.36,smoothstep(3.,14.,r)); c+=vec3(.94,1.,1.07)*max(0.,want-l); }   /* 翅膀尖不要黑：遠遠看只剩兩個小黑點 */
  vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.); float s=dot(n,uSunDir), up=n.y*.5+.5;
  vec3 E=uSkyL*uAmb*uLit.y*mix(.36,1.,up)+uSunL*uSun*uLit.x*vA.y*(max(s,0.)*.95+max(-s,0.)*vec3(.32,.36,.46)); o=vec4(airOn(tone(c*E),P),vA.x); }`;

async function createGulls(ctx) {
  const { tier = "high", still = false, base } = ctx, at = base + "life/", J = await (await fetch(at + "gull.json")).json(), buf = await (await fetch(at + "gull.bin")).arrayBuffer(), n = J.v, F = J.f + 1;
  const q = new Int16Array(buf, 0, n * F * 3), uv = new Uint16Array(buf, n * F * 6, n * 2), ix = new Uint16Array(buf, n * F * 6 + n * 4, J.t * 3), nn = new Int8Array(buf, n * F * 6 + n * 4 + J.t * 6, n * F * 3);
  const p4 = new Float32Array(n * F * 4), n4 = new Float32Array(n * F * 4); for (let i = 0; i < n * F; i++) for (let k = 0; k < 3; k++) { p4[i * 4 + k] = q[i * 3 + k] / 32767 * J.R; n4[i * 4 + k] = nn[i * 3 + k] / 127; }
  const table = d => { const a = new Uint16Array(d.length); for (let i = 0; i < d.length; i++) a[i] = THREE.DataUtils.toHalfFloat(d[i]); const t = new THREE.DataTexture(a, n, F, THREE.RGBAFormat, THREE.HalfFloatType); t.needsUpdate = true; return t; }, tP = table(p4), tN = table(n4);
  const map = await new THREE.TextureLoader().loadAsync(at + "gull.webp"); map.colorSpace = THREE.NoColorSpace; map.flipY = false; map.anisotropy = 2; await ctx.feed?.(map);
  const MAX = 18, g = new THREE.InstancedBufferGeometry(), birds = new Float32Array(MAX * 12);   /* 每隻在哪裡、朝哪邊：十幾個數字直接交給著色器。以前每格重傳三條頂點緩衝，兩隻海鷗就要 0.015 毫秒 */ g.setAttribute("uvw", new THREE.BufferAttribute(uv, 2, true)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.instanceCount = 0;
  const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS.replace("__N__", MAX * 3), fragmentShader: FS, side: THREE.DoubleSide, uniforms: { ...landscape, uB: { value: birds }, tP: { value: tP }, tN: { value: tN }, map: { value: map }, uSkyL: { value: new THREE.Vector3(...SKYLIGHT) }, uSunL: { value: new THREE.Vector3(...SUNLIGHT) } } }); m.alphaToCoverage = true;
  const e = new THREE.Mesh(g, m), o = {}, less = tier === "low" ? .6 : 1; e.frustumCulled = false; e.renderOrder = 7; e.name = "gulls"; e.layers.set(1); ctx.camera.layers.enable(1);   /* 第 1 層：只有主鏡頭看得到，不進倒影 */ const born = new Map();
  return { object: e, ready: Promise.resolve(), birds: BIRDS, fly,
    update(f) { let k = 0; m.uniforms.uSunL.value.lerpVectors(DAWN_L, DAY_L, U.uDay.value); const t = still ? 40 : f.time * .62 + 40;   /* 2026-12-29：飛慢一點、拍翅膀也慢，路線一樣 */ const near = f.pose;
      for (const b of BIRDS) { const [a, z] = b.f.p; if (k >= MAX || f.p < a || f.p > z || (less < 1 && b.q[0] > less * 6.28)) continue; fly(b, t, o, f.w < f.h); const show = Math.min(1, (f.p - a) / .02, (z - f.p) / .02), d = Math.hypot(o.x - near.x, o.y - near.y, o.z - near.z), fade = show * Math.min(1, Math.max(0, (d - 1.2) / 1.5)); if (fade <= .01) continue;
        let alpha=fade;
        birds.set([o.x, o.y, o.z, b.s, o.yaw, o.pitch, o.bank, alpha, o.beat, o.glide, b.f.sun, 0], k * 12); k++; }
      e.visible = k > 0; g.instanceCount = k; },
    dispose() { for (const x of [tP, tN, map, m, g]) x.dispose(); } };
}
export { createGulls };
