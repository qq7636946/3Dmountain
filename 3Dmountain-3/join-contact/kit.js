/* 場景共用的小工具：載圖、編譯、畫一整面、先畫到一張圖上（2027-01-02） */
const nap = ms => new Promise(r => setTimeout(r, ms));
export const mix = (a, b, t) => a + (b - a) * t, sat = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, w = (a, b, v) => (v = sat((v - a) / (b - a)), v * v * (3 - 2 * v));
/* 水滴的大小照這個算：電腦照高度、手機照寬度（平板不要跟著變大）；low ＝ 橫放的手機，wideTab ＝ 直放的平板 */
export const unit = (W, H, tall) => tall ? Math.min(W, H * .49) : H, low = () => innerHeight < 520 && innerWidth > innerHeight, wideTab = () => innerWidth > 760;
export function kit(gl, phone) {
  const par = gl.getExtension("KHR_parallel_shader_compile"), ani = gl.getExtension("EXT_texture_filter_anisotropic"), empty = gl.createVertexArray();
  const QUAD = `#version 300 es\nout vec2 v;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);v=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
  return {
    empty, begin(fs, vs = QUAD) { const p = gl.createProgram(), L = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([k, s]) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); return o; }); gl.linkProgram(p); return { p, L, u: {} }; },
    async ready(q, units = {}) { const p = q.p || q; if (par) while (!gl.isContextLost() && !gl.getProgramParameter(p, par.COMPLETION_STATUS_KHR)) await nap(8); if (!q.u) return q; if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(q.L.map(o => gl.getShaderInfoLog(o)).join("") + gl.getProgramInfoLog(p)); gl.useProgram(p); for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const k = gl.getActiveUniform(p, i).name.replace("[0]", ""); q.u[k] = gl.getUniformLocation(p, k); if (k in units) gl.uniform1i(q.u[k], units[k]); } return q; },
    set(q, o) { gl.useProgram(q.p); for (const k in o) { const l = q.u[k], v = o[k]; if (!l) continue; typeof v === "number" ? gl.uniform1f(l, v) : gl[`uniform${v.length}fv`](l, v); } },
    async image(f) { f = new URL(f, location.href).href; const r = await (window.__EARLY__?.[f] || fetch(f)), q = r?.ok ? r : await fetch(f); if (!q.ok) throw Error(q.status + " " + f); return createImageBitmap(await q.blob(), { premultiplyAlpha: "none", colorSpaceConversion: "none" }); },
    tex(unit, im, { rep = false, mip = true, an = 1 } = {}) {
      const t = gl.createTexture(), T = gl.TEXTURE_2D; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(T, t); gl.texStorage2D(T, mip ? Math.floor(Math.log2(Math.max(im.width, im.height))) + 1 : 1, gl.RGBA8, im.width, im.height); gl.texSubImage2D(T, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, im);
      gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(T, k, rep ? gl.REPEAT : gl.CLAMP_TO_EDGE); if (mip) gl.generateMipmap(T); if (ani && an > 1) gl.texParameterf(T, ani.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(phone ? 4 : an, gl.getParameter(ani.MAX_TEXTURE_MAX_ANISOTROPY_EXT))); im.close?.(); return t;
    },
    target() { const f = { fb: gl.createFramebuffer(), t: null, w: 0, h: 0, size(a, b) { if (f.w === a && f.h === b) return; f.w = a; f.h = b; if (f.t) gl.deleteTexture(f.t); f.t = gl.createTexture(); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, f.t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, a, b); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.bindFramebuffer(gl.FRAMEBUFFER, f.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, f.t, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); } }; return f; },
    full() { gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  };
}
