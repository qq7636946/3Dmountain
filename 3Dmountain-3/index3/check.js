/* 檢查卡（2026-12-30）：網址後面加 ?check=1 才會載入。哪一塊沒出來、顯示卡是哪一張、錯誤訊息，直接寫在畫面上，拍照就看得到 */
export function check(S, renderer, scene, tier) {
  const box = document.createElement("pre"), gl = renderer.getContext(), d = gl.getExtension("WEBGL_debug_renderer_info");
  box.style.cssText = "position:fixed;left:12px;right:12px;bottom:12px;max-height:46vh;overflow:auto;margin:0;padding:14px 16px;z-index:2147483000;border-radius:16px;background:rgba(8,28,44,.86);color:#fff;font:12px/1.7 monospace;white-space:pre-wrap;word-break:break-all;user-select:text;touch-action:pan-y";
  document.body.append(box);
  const show = () => {
    const seen = n => { let m = null; scene.traverse(o => { if (o.isMesh && o.name === n) m = o; }); if (!m) return "沒有載到"; const p = renderer.properties.get(m.material).currentProgram; return p?.diagnostics ? "顯示卡編不過：" + (p.diagnostics.programLog || p.diagnostics.fragmentShader?.log || "").slice(0, 300) : "有"; };
    box.textContent = [`天空：${seen("sky")}`, `海：${seen("sea")}`, `河：${seen("river")}`, `錯誤：${S.errors.length ? S.errors.join("\n　　　") : "沒有"}`, `畫質：${tier}　貼圖上限：${renderer.capabilities.maxTextureSize}`, `顯示卡：${gl.getParameter(d ? d.UNMASKED_RENDERER_WEBGL : gl.RENDERER)}`, `瀏覽器：${navigator.userAgent}`].join("\n");
  };
  show(); setInterval(show, 1500);
}
