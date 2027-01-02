/* 選單的岩石，先準備好（2027-01-02）：原本要等滑鼠靠近、手指按下去才開始拿圖（手機要等一到三秒）。
   現在頁面開好、手停著的時候就備好；來不及的話，碰到按鈕立刻插隊，選單先用墊底圖（menu.css）。
   畫的程式和圖：index-v4/ui/deep.js、index-v4/ui/img（五頁同一份，看過一頁就不用再拿） */
const nap = ms => new Promise(r => setTimeout(r, ms)), W = window, doc = document;
export const FAST = 720, SHUT = 600;                                                  /* 打開、關起來要多久 */
/* nav 選單、burger 按鈕、on() 選單開著嗎、begun 頁面開好了（Promise）、busy() 正在捲嗎、edge 現成的畫布（沒有就自己開一張）、z 疊在哪一層、id */
export async function rock({ nav, burger, on, begun, busy = () => false, edge = null, z = 15, id = "", phone = innerWidth <= 760, src = "../index-v4/ui/deep.js" }) {
  let hurry = false; const asked = new Promise(r => { const go = () => { hurry = true; r(); }, near = e => { if (e.pointerType === "mouse" && e.clientX > innerWidth * .66 && e.clientY < innerHeight * .34) { W.removeEventListener("pointermove", near); go(); } }; W.addEventListener("pointermove", near, { passive: true }); for (const k of ["focus", "pointerdown", "click"]) burger.addEventListener(k, go, { once: true }); });
  let seen = 0; const moved = () => { seen = performance.now(); }; for (const k of ["scroll", "wheel", "touchmove"]) W.addEventListener(k, moved, { passive: true });
  const rest = () => !doc.hidden && performance.now() - seen > 500 && !busy(), calm = async () => { do await nap(hurry || on() ? 0 : 90); while (doc.hidden || !(hurry || on() || rest())); };
  await Promise.race([asked, (async () => { await begun; await nap(900); while (!rest()) await nap(250); })()]);
  for (const f of ["stone.avif", "grain.avif", "net.webp"]) fetch(new URL("../index-v4/ui/img/" + f, import.meta.url), { priority: "low" }).catch(() => { });      /* 三張一起拿，不一張等一張 */
  edge = await edge || own(z, id, nav); if (!edge) return null;
  const { createDeep } = await import(new URL(src, import.meta.url).href), deep = createDeep(edge, { phone, calm }); if (!deep || !await deep.ready) return null;
  warm(nav, on); return deep;
}
/* 自己開一張透明畫布：平常縮成 1 點、不畫 */
function own(z, id, nav) {
  const cv = Object.assign(doc.createElement("canvas"), { width: 1, height: 1 }); if (id) cv.id = id; cv.setAttribute("aria-hidden", "true"); cv.style.cssText = `position:fixed;inset:0;z-index:${z};width:100%;height:100%;visibility:hidden;pointer-events:none`;
  const gl = cv.getContext("webgl2", { alpha: true, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" }); if (!gl) return null; if (id) nav.before(cv); else doc.body.append(cv); let lent = null; W.addEventListener("resize", () => lent?.());
  return { canvas: cv, box: doc.documentElement, gl, mend() { }, lend(f, look = true) { if (lent || gl.isContextLost()) return false; lent = f; if (look) cv.style.visibility = "visible"; return true; }, back() { if (!lent) return; lent = null; cv.style.visibility = "hidden"; cv.width = cv.height = 1; } };
}
/* 暖機：選單的字在空檔先用看不見的濃度畫一次，第一次打開才不會頓 */
export const warm = (nav, on) => { if (on()) return; nav.classList.add("is-pre"); setTimeout(() => nav.classList.remove("is-pre"), 120); };
/* 選單先開了，岩石才到：直接鋪滿，墊底圖再慢慢散掉，看起來就是對焦 */
export function late(deep, nav, x, y) {
  if (!deep.open(x, y, 1)) return false; const S = deep.S; S.age = S.lit = 1; S.cx = S.mx; S.cy = S.my; S.hits.length = 0;
  requestAnimationFrame(() => requestAnimationFrame(() => { nav.classList.add("is-late", "is-deep"); setTimeout(() => nav.classList.remove("is-late"), 700); })); return true;
}
