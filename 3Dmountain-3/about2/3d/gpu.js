/* 全螢幕的小工作、讓一格、分條上傳:post.js、ball.js、engine.js 共用(2026-12-29) */
import * as THREE from "three";
import { feed as strips } from "./valley/feed.js";

/* 等下一格;分頁在背景的時候最多等 60 毫秒 */
export const frame = () => new Promise(r => { let d = false; const f = () => { if (!d) { d = true; r(); } }; requestAnimationFrame(f); setTimeout(f, 60); });
/* 進場的時候:連續做了 10 毫秒才讓一下,不白等一整格 */
let sliceAt = performance.now();
export const quickTick = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => { sliceAt = performance.now(); r(); }; c.port2.postMessage(0); });
export const breathe = () => performance.now() - sliceAt > 10 ? quickTick() : Promise.resolve();
/* 大張的圖切成一條一條送到顯示卡 */
export const feed = (renderer, t, wait = frame) => strips(renderer, t, wait);

const TRI = new THREE.BufferGeometry(); TRI.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const FSV = `in vec3 position; out vec2 v; void main(){ v=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`;
export const PASSES = [];   /* 還在用的全螢幕小工作:一開頁就可以請顯示卡在背景編譯 */
export function fullscreen(frag, uniforms, defines) {
  const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: FSV, fragmentShader: frag, uniforms, ...(defines && { defines }), depthTest: false, depthWrite: false }), mesh = new THREE.Mesh(TRI, m), scene = new THREE.Scene(); mesh.frustumCulled = false; scene.add(mesh); PASSES.push(scene);
  const cam = new THREE.Camera(); return { m, u: uniforms, ready: r => r.compileAsync(scene, cam).catch(() => { }), draw(r, target) { r.setRenderTarget(target || null); r.render(scene, cam); } };
}
/* 顏色:山谷直接算出「看到的顏色」。模糊、折射要在光的強度上做,亮的地方才會化成光斑。E 換成光,S 換回來;S(E(c)) 剛好等於 c */
export const LIGHTS = /* glsl */`vec3 E(vec3 c){ vec3 q=c*c; return q/(1.-.84*q); } vec3 T(vec3 x){ return x/(1.+.84*x); } vec3 S(vec3 x){ return sqrt(T(max(x,0.))); }`;
