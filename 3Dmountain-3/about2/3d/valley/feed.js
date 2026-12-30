/* 大張的貼圖切成一條一條送到顯示卡（一次約一百萬點、中間讓一格）：一整張一次送，正在看的畫面會頓一下。
   2026-12-29:不再先裁一小張出來(每一條要多抄一次),直接告訴顯示卡從第幾排開始讀;捲動的時候一條再小一半 */
import * as THREE from "three";
export async function feed(renderer, x, wait, size = 1 << 20) {
  const b = x.image, w = b?.width || 0, h = b?.height || 0, gl = renderer.getContext(), one = async () => { renderer.initTexture(x); await wait(); };
  if (w * h < size * 1.24 || !x.source || typeof ImageBitmap === "undefined" || !(b instanceof ImageBitmap)) return one();
  const mips = x.generateMipmaps; if (mips) { x.generateMipmaps = false; x.mipmaps = Array.from({ length: Math.floor(Math.log2(Math.max(w, h))) + 1 }, () => ({ width: w, height: h })); }   /* 先只要空位，內容和縮圖等一下自己填 */
  x.source.dataReady = false; renderer.initTexture(x); x.source.dataReady = true; if (mips) { x.mipmaps = []; x.generateMipmaps = true; } const T = renderer.properties.get(x).__webglTexture; if (!T) return one(); await wait();
  const rows = Math.max(32, Math.round(size / w)), F = { [THREE.RedFormat]: gl.RED, [THREE.RGFormat]: gl.RG }[x.format] || gl.RGBA;
  for (let y = 0; y < h; y += rows) {
    renderer.state.bindTexture(gl.TEXTURE_2D, T); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, y); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, w, Math.min(rows, h - y), F, gl.UNSIGNED_BYTE, b); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0); await wait(); }
  if (mips) { renderer.state.bindTexture(gl.TEXTURE_2D, T); gl.generateMipmap(gl.TEXTURE_2D); await wait(); }
}
/* <head> 已經先去抓的檔案(about2.html 的 __VAL__):有就直接拿,沒有就現在抓 */
export const grab = (url, o) => { const w = window.__VAL__, k = new URL(url, document.baseURI).href, p = w?.[k]; if (!p) return fetch(url, o); delete w[k]; return p.then(r => r || fetch(url, o)); };
