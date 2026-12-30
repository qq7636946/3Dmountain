/* 內頁的開頭（2026-12-26）：字和按鈕先出場，不等 3D；3D（engine.js）載好之後，第一張圖原地動起來。
   3D 開不起來（舊電腦、檔案沒載到）：一站一張圖，照一般網頁往下讀，字和連結都在。 */
import { createPage } from "./page.js";

const page = createPage(); page.enter();
window.__FI_AGAIN__ = async hash => page.reset(hash);        /* 3D 還沒好就離開、又回來（換頁）：先把選單關掉、回到該在的地方；3D 好了之後 engine.js 會換成它自己的 */
if (!page.stops.length) page.plain(); else { /* 2026-12-30 重整的那一刻瀏覽器可能還沒把顯示卡讓出來(3D 一時開不起來):等一下再試,最多三次,不要一次失敗就一直停在靜態圖 */
  const go = k => import("./3d/engine.js").then(m => m.start(page)).catch(e => { if (k && window.WebGL2RenderingContext && /WebGL context/i.test(e?.message || "")) return new Promise(r => setTimeout(r, 800)).then(() => go(k - 1)); console.error(e); page.plain(); }); go(3); }
