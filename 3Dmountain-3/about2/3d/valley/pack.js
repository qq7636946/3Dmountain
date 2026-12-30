/* 把疊在一起的灰階圖（上下一張一張）在顯示卡上併成一張彩色貼圖：不佔主程式時間，壓縮也不會弄壞數值（2026-12-26） */
import * as THREE from "three";
import { grab } from "./feed.js";
/* code：把第 0、1、2… 張（函式 g(i)）變成 vec4 o */
export async function packStack(ctx, url, n, code, { wrap = THREE.RepeatWrapping, mip = true, aniso = 8, uniforms = {} } = {}) {
  const pic = await createImageBitmap(await (await grab(url)).blob(), { imageOrientation: "none", premultiplyAlpha: "none", colorSpaceConversion: "none" }), t = new THREE.Texture(pic); t.colorSpace = THREE.NoColorSpace; t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; await ctx.feed(t);
  const w = pic.width, h = pic.height / n, R = ctx.renderer, rt = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, generateMipmaps: mip, minFilter: mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: wrap, wrapT: wrap }); rt.texture.colorSpace = THREE.NoColorSpace; rt.texture.anisotropy = Math.min(aniso, R.capabilities.getMaxAnisotropy());
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: { t: { value: t }, ...uniforms }, vertexShader: `in vec3 position; void main(){ gl_Position=vec4(position,1.); }`,
    fragmentShader: `precision highp float; precision highp sampler2D; uniform sampler2D t; out vec4 o; float g(int i){ ivec2 q=ivec2(gl_FragCoord.xy); return texelFetch(t,ivec2(q.x,q.y+i*${h}),0).r; } void main(){ ${code} }` }), q = new THREE.Mesh(g, m), s = new THREE.Scene(); q.frustumCulled = false; s.add(q);
  const cam = new THREE.Camera(); await R.compileAsync(s, cam).catch(() => { });   /* 2026-12-29:著色器先在背景編好才畫,畫面不會停下來等 */
  const old = R.getRenderTarget(); R.setRenderTarget(rt); R.render(s, cam); R.setRenderTarget(old); m.dispose(); g.dispose(); t.dispose(); pic.close?.(); return rt.texture;
}
