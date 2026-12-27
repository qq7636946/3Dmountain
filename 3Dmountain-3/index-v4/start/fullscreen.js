/* 整個畫面跑一次的小工作（水線那一層用）：一個大三角形蓋滿畫面 */
import * as THREE from "three";
const TRI = new THREE.BufferGeometry(); TRI.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const FSV = `in vec3 position; out vec2 v; void main(){ v=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`;
export function fullscreen(frag, uniforms, defines) {
  const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: FSV, fragmentShader: frag, uniforms, ...(defines && { defines }), depthTest: false, depthWrite: false }), mesh = new THREE.Mesh(TRI, m), scene = new THREE.Scene(), cam = new THREE.Camera(); mesh.frustumCulled = false; scene.add(mesh);
  return { m, u: uniforms, ready: r => r.compileAsync(scene, cam).catch(() => { }), draw(r, target) { r.setRenderTarget(target || null); r.render(scene, cam); } };
}
