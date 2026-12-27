/* 相連的外框（2026-12-27，跟著 ?card=pin、?card=coast 一起載入，?ui=flat 不載）：膠囊和圓鈕各自一塊，外面用同一條細線包起來，中間收成一個腰。
   外框是一張不會動的 SVG，照裡面幾塊的實際大小算一次（視窗改變、換字才重算），不用模糊、不用濾鏡。樣子在 shell.css */
import { CARDS } from "./data.js";
const f = v => +v.toFixed(2);
/* 一串膠囊的外框。S：沿著同一條軸，每一塊兩端圓心 a、b 和半徑 r；n：腰的一半寬；vert：直的 */
export function chain(S, n, vert) {
  const P = (u, v) => vert ? f(v) + " " + f(u) : f(u) + " " + f(v), A = (r, s, u, v) => `A${f(r)} ${f(r)} 0 0 ${vert ? 1 - s : s} ${P(u, v)}`;
  const J = S.slice(1).map((B, i) => { const a = S[i], d = B.a - a.b, R = a.r, r = B.r; let lo = 0, hi = 900, q = 0, x = 0, y = 0;
    for (let k = 0; k < 40; k++) { q = (lo + hi) / 2; x = (d * d + (R + q) ** 2 - (r + q) ** 2) / (2 * d); y = Math.sqrt(Math.max(0, (R + q) ** 2 - x * x)); if (y - q > n) hi = q; else lo = q; }   /* 兩個圓之間補一段反向的圓弧，剛好碰到兩邊 */
    return { q, u: a.b + x * R / (R + q), v: y * R / (R + q), U: B.a + (x - d) * r / (r + q), W: y * r / (r + q) }; });
  const Z = S[S.length - 1], O = S[0]; let s = "M" + P(O.a, -O.r);
  S.forEach((c, i) => { const j = J[i]; s += "L" + P(c.b, -c.r); if (j) s += A(c.r, 1, j.u, -j.v) + A(j.q, 0, j.U, -j.W) + A(S[i + 1].r, 1, S[i + 1].a, -S[i + 1].r); });
  s += A(Z.r, 1, Z.b + Z.r, 0) + A(Z.r, 1, Z.b, Z.r);
  for (let i = S.length - 1; i >= 0; i--) { const c = S[i], j = J[i - 1]; s += "L" + P(c.a, c.r); if (j) s += A(c.r, 1, j.U, j.W) + A(j.q, 0, j.u, j.v) + A(S[i - 1].r, 1, S[i - 1].b, S[i - 1].r); }
  return s + A(O.r, 1, O.a - O.r, 0) + A(O.r, 1, O.a, -O.r) + "Z";
}
/* 每條河的英文字：網站原本的四個字。01 是 AI 量化交易（客戶的圖） */
const WORD = { ai: "RESEARCH", public: "TECHNOLOGY", private: "PARTNERSHIP", derivatives: "DISCIPLINE" };
const el = (tag, cls, html = "") => { const n = document.createElement(tag); n.className = cls; n.innerHTML = html; n.setAttribute("aria-hidden", "true"); return n; };

export function createShell({ ui, V, M, coast }) {
  const $ = s => ui.querySelector(s), L = [], line = c => { const n = document.createElementNS("http://www.w3.org/2000/svg", "svg"); n.setAttribute("class", "sh" + (c ? " " + c : "")); n.setAttribute("aria-hidden", "true"); n.append(document.createElementNS("http://www.w3.org/2000/svg", "path")); return n; };
  const add = (host, parts, o = {}) => { const s = line(o.ctl && "cm-ctl"); host.prepend(s); L.push({ s, host, parts, ...o }); return s; };
  ui.classList.add("is-shell"); document.documentElement.classList.add("is-shell");
  /* 上面：選單 */ const top = $(".cm-top"); add(top, [$(".cm-top > .v4-glass"), $(".cm-burger")], { ctl: 1 });
  /* 左邊：章節＋水聲 */ const rail = $(".cm-rail"), sound = $(".cm-sound"); add(rail, [$(".cm-cap"), sound], { vert: 1, ctl: 1 });
  /* 右下：自由探索 */ const go = $(".cm-go .v4-pill"); add(go, [go.children[0], go.children[1]]);
  /* 手機下面：上一章、現在、下一章 */ const pill = $(".cm-pill"); add(pill, [...pill.children]);
  /* 卡片：上一張、下一張 */ const foot = $(".cm-foot"); add(foot, [...foot.querySelectorAll(".cm-key")]);
  /* 帶箭頭的按鈕：選單、最新消息 */
  const arrow = b => { if (!b || b.$sh) return; b.$sh = 1; const svg = b.querySelector("svg"); let w = b.querySelector("span"); if (!w) { w = el("span", ""); w.append(...[...b.childNodes].filter(n => n !== svg && n !== w)); w.removeAttribute("aria-hidden"); b.prepend(w); } w.classList.add("sh-word"); const d = el("i", "sh-disc"); svg.replaceWith(d); d.append(svg); b.classList.add("sh-go"); add(b, [w, d]); };
  arrow($(".cm-side .is-go"));
  /* 四條河的標記：號碼＋英文字（手機是中文名），收起來時號碼放進光點 */
  const order = coast ? ["public", "private", "derivatives", "ai"] : CARDS.map(c => c.id);
  for (const m of M) { const no = "0" + (order.indexOf(m.id) + 1), t = m.tag = el("span", "cm-tag", `<b>${no}</b><span class="w"><i lang="en">${WORD[m.id]}</i><u>${m.zh}</u></span>`); add(t, [t.children[0], t.children[1]]); m.el.append(t); m.el.querySelector(".cm-disc").innerHTML = `<b>${no}</b>`; }
  function wrap(o) {
    const h = o.host.getBoundingClientRect(), vis = o.parts.every(n => n.offsetWidth); o.s.style.display = vis ? "" : "none"; if (!vis || !h.width) return;
    const v = o.vert, B = o.parts.map(n => { if (o.vert || o.host !== n.parentNode) { const r = n.getBoundingClientRect(); return [r.left - h.left, r.top - h.top, r.width, r.height]; } return [n.offsetLeft, n.offsetTop, n.offsetWidth, n.offsetHeight]; }), c = B[0], mid = v ? c[0] + c[2] / 2 : c[1] + c[3] / 2, R = Math.max(...B.map(b => (v ? b[2] : b[3]) / 2)) + (V.small ? 5 : 5.5);
    const S = B.map(b => { const s = v ? b[1] : b[0], len = v ? b[3] : b[2], r = (v ? b[2] : b[3]) / 2; return { a: s + r, b: s + len - r, r: R }; });
    const d = chain(S, R * .46, v); if (d !== o.d) o.s.firstChild.setAttribute("d", o.d = d); const x = v ? mid : 0, y = v ? 0 : mid; o.s.style.left = f(x) + "px"; o.s.style.top = f(y) + "px"; o.R = R;
  }
  return {
    arrow, words: WORD,
    measure() {
      arrow(document.querySelector(".news a.is-go")); for (const o of L) if (o.host.isConnected) wrap(o);
      const t = M[0].tag, h = t.offsetHeight, Y = V.tagY = Math.round(h / 2 + (V.small ? 17 : Math.max(24, V.w * .0165)));
      ui.style.setProperty("--ty", Y + "px"); for (const m of M) { m.tw = m.tag.offsetWidth; m.th = h; m.nh = m.name.offsetHeight || 44; } V.nx = parseFloat(getComputedStyle(M[0].name).left) - M[0].el.offsetWidth / 2 || 40;
      for (const n of ui.querySelectorAll(".cm-lead path")) n.setAttribute("d", `M0 -7 V${-(Y - h / 2 + 1)}`);
    },
    /* 一個標記可以站的幾種樣子，由好到不好；回傳它佔的格子 */
    count: () => V.small ? 6 : 4,
    boxes(m, x, y, i) {
      if (V.small) { const low = i > 2, dx = [0, -.3, .3][i % 3] * m.tw, Y = low ? y + V.tagY : y - V.tagY; return [[x + dx - m.tw / 2, Y - m.th / 2, x + dx + m.tw / 2, Y + m.th / 2]]; }
      const low = i > 1, left = i & 1, Y = low ? y + V.tagY : y - V.tagY; return [[x - m.tw / 2, Y - m.th / 2, x + m.tw / 2, Y + m.th / 2], left ? [x - V.nx - m.nw, y - m.nh / 2, x - V.nx, y + m.nh / 2] : [x + V.nx, y - m.nh / 2, x + V.nx + m.nw, y + m.nh / 2]];
    },
    side(m, i, on) { const low = V.small ? i > 2 : i > 1; on(m.el, "is-low", low); on(m.el, "is-left", !V.small && !!(i & 1)); m.tag.style.translate = `calc(-50% + ${V.small ? f([0, -.3, .3][i % 3] * m.tw) : 0}px) -50%`; }
  };
}
