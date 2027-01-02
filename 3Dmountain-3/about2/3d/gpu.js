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
  const cam = new THREE.Camera(); return { m, u: uniforms, ready: r => r.compileAsync(scene, cam).catch(() => { }), draw(r, target) { r.setRenderTarget(target || null); if (!quick(r, m, target)) { r.render(scene, cam); learn(r, m); } } };
}
/* 2027-01-02 整片畫面只有一個三角形，不用每一道都請 three 把場景、燈光、排序整理一遍（一格有六、七道，光整理就比下指令久三倍）。
   第一次照舊走 render()：編譯、上傳、建頂點都由它做；之後直接下指令。程式、貼圖、混色、遮罩都經過 three 自己的 state，前後接著用不會亂。
   貼圖還沒上傳、要換大小、目標是多重取樣的時候，一樣走原來的路 */
const SAMPLER = new Set([0x8B5E, 0x8B62, 0x8B60, 0x8DC1]), unit = { n: 0, all: null, state: null, allocateTextureUnit() { return this.n++; }, setTexture2D(t, i) { this.state.bindTexture(0x0DE1, this.all.get(t).__webglTexture, 0x84C0 + i); } };
function learn(r, m) { const q = r.properties.get(m), p = q.currentProgram, gl = r.getContext(); if (!p || !q.uniformsList || p.getAttributes().position?.location !== 0) return; q.quick = { program: p.program, list: q.uniformsList.map(e => [e, m.uniforms[e.id]]), maps: q.uniformsList.filter(e => SAMPLER.has(e.type)).map(e => m.uniforms[e.id]), vao: gl.getParameter(gl.VERTEX_ARRAY_BINDING) }; }
function quick(r, m, target) {
  const all = r.properties, k = all.get(m).quick; if (!k || target?.samples) return false; for (const u of k.maps) { const t = u.value; if (!t?.isTexture) return false; const w = all.get(t); if (!w.__webglTexture || !t.isRenderTargetTexture && t.version > 0 && w.__version !== t.version) return false; }
  const gl = r.getContext(), st = r.state, { depth, color } = st.buffers; if (r.autoClear) { depth.setMask(true); color.setMask(true); r.clear(r.autoClearColor, r.autoClearDepth, r.autoClearStencil); }
  st.setMaterial(m, false); st.useProgram(k.program); unit.n = 0; unit.all = all; unit.state = st; for (const [e, u] of k.list) e.setValue(gl, u.value, unit);
  const was = gl.getParameter(gl.VERTEX_ARRAY_BINDING); if (was !== k.vao) gl.bindVertexArray(k.vao); gl.drawArrays(gl.TRIANGLES, 0, 3); if (was !== k.vao) gl.bindVertexArray(was); depth.setMask(true);
  if (target?.texture.generateMipmaps) { st.bindTexture(gl.TEXTURE_2D, all.get(target.texture).__webglTexture); gl.generateMipmap(gl.TEXTURE_2D); st.unbindTexture(); } return true;
}
/* 顏色:山谷直接算出「看到的顏色」。模糊、折射要在光的強度上做,亮的地方才會化成光斑。E 換成光,S 換回來;S(E(c)) 剛好等於 c */
export const LIGHTS = /* glsl */`vec3 E(vec3 c){ vec3 q=c*c; return q/(1.-.84*q); } vec3 T(vec3 x){ return x/(1.+.84*x); } vec3 S(vec3 x){ return sqrt(T(max(x,0.))); }`;
