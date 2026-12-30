/* 把疊在一起的灰階圖（上下一張一張）在顯示卡上併成一張彩色貼圖。算法和 index-v4/water/pack.js 完全一樣，
   只差在：小程式先送去編譯，編好才用。以前六張圖各讓整頁停下來等 0.06 秒（2026-12-30） */
import * as THREE from "three";
const VS = `in vec3 position; void main(){ gl_Position=vec4(position,1.); }`,
  FS = code => `precision highp float; precision highp sampler2D; uniform sampler2D t; uniform int H; out vec4 o; float g(int i){ ivec2 q=ivec2(gl_FragCoord.xy); return texelFetch(t,ivec2(q.x,q.y+i*H),0).r; } void main(){ ${code} }`;
const tri = () => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); return g; };
const make = (code, t, h, uniforms) => { const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: { t: { value: t }, H: { value: h }, ...uniforms }, vertexShader: VS, fragmentShader: FS(code) }), q = new THREE.Mesh(tri(), m), s = new THREE.Scene(); q.frustumCulled = false; s.add(q); return { m, q, s, cam: new THREE.Camera() }; };
/* 開頁面就先送去編譯；回傳的函式在全部用完以後收掉 */
export function prepare(renderer, codes) { const L = codes.map(c => make(c, null, 1)); for (const x of L) renderer.compile(x.s, x.cam); return () => { for (const x of L) { x.m.dispose(); x.q.geometry.dispose(); } }; }
/* code：把第 0、1、2… 張（函式 g(i)）變成 vec4 o */
export async function packStack(ctx, url, n, code, { wrap = THREE.RepeatWrapping, mip = true, aniso = 8, uniforms = {} } = {}) {
  const R = ctx.renderer, x = make(code, null, 1, uniforms), built = R.compileAsync(x.s, x.cam).catch(() => { });
  const pic = await createImageBitmap(await (await fetch(url)).blob(), { imageOrientation: "none", premultiplyAlpha: "none", colorSpaceConversion: "none" }), t = new THREE.Texture(pic); t.colorSpace = THREE.NoColorSpace; t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; await ctx.feed(t);
  const w = pic.width, h = pic.height / n, rt = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, generateMipmaps: mip, minFilter: mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: wrap, wrapT: wrap }); rt.texture.colorSpace = THREE.NoColorSpace; rt.texture.anisotropy = Math.min(aniso, R.capabilities.getMaxAnisotropy());
  await built; x.m.uniforms.t.value = t; x.m.uniforms.H.value = h;
  const old = R.getRenderTarget(); R.setRenderTarget(rt); R.render(x.s, x.cam); R.setRenderTarget(old); x.m.dispose(); x.q.geometry.dispose(); t.dispose(); pic.close?.(); return rt.texture;
}
