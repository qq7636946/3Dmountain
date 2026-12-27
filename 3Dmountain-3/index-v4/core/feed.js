/* 大張的貼圖切成一條一條送到顯示卡（一次約一百萬點、中間讓一格）：一整張一次送，正在看的畫面會頓一下 */
import * as THREE from "three";
export async function feed(renderer, x, wait) {
  const b = x.image, w = b?.width || 0, h = b?.height || 0, gl = renderer.getContext(), one = async () => { renderer.initTexture(x); await wait(); };
  if (w * h < 1.3e6 || !x.source || typeof ImageBitmap === "undefined" || !(b instanceof ImageBitmap)) return one();
  const mips = x.generateMipmaps; if (mips) { x.generateMipmaps = false; x.mipmaps = Array.from({ length: Math.floor(Math.log2(Math.max(w, h))) + 1 }, () => ({ width: w, height: h })); }   /* 先只要空位，內容和縮圖等一下自己填 */
  x.source.dataReady = false; renderer.initTexture(x); x.source.dataReady = true; if (mips) { x.mipmaps = []; x.generateMipmaps = true; } const T = renderer.properties.get(x).__webglTexture; if (!T) return one(); await wait();
  const rows = Math.max(32, Math.round((1 << 20) / w)), F = { [THREE.RedFormat]: gl.RED, [THREE.RGFormat]: gl.RG }[x.format] || gl.RGBA;
  for (let y = 0; y < h; y += rows) { const n = Math.min(rows, h - y), s = await createImageBitmap(b, 0, y, w, n, { colorSpaceConversion: "none", premultiplyAlpha: "none" });
    renderer.state.bindTexture(gl.TEXTURE_2D, T); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, F, gl.UNSIGNED_BYTE, s); s.close(); await wait(); }
  if (mips) { renderer.state.bindTexture(gl.TEXTURE_2D, T); gl.generateMipmap(gl.TEXTURE_2D); await wait(); }
}
