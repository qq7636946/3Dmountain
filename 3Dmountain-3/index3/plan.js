/* 路的平面圖（只有數字和純函式）。單位＝螢幕高度。
   座標的意思：x、y 是「水面上的一點」。鏡頭走到 pan 時，中線（y=.5）上的點在螢幕 x = (x - pan) * h；
   其他高度多一點透視：螢幕 x = w/2 + ((x - pan) * h - w/2) * persp(y)，螢幕 y = y * h（鏡頭只往右走，所以 y 不變）。
   sea.place() 必須給一樣的答案；鏡頭的角度只寫在這裡（CAM），誰要改就改這裡。 */
export const CAM = { tilt: 24.2, fov: 42 };
const TT = Math.tan(CAM.tilt * Math.PI / 180), TF = Math.tan(CAM.fov * Math.PI / 360);
export const persp = y => 1 - (.5 - y) * 2 * TF * TT;
/* 直的手機要不要全部置中（2026-12-30）：<html data-way-mid>，由頁面決定；沒寫的舊頁照原本靠左 */
const MID = () => !!globalThis.document?.documentElement.hasAttribute("data-way-mid");
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* 最後一站以後不停下來：鏡頭沿著路再往前飛、慢慢升高，一路進到雲裡（雲也是這樣往左、往後退的）。
   p＝整頁的位置，t＝雲蓋滿的進度 0–1，a＝寬高比。回傳 [往前幾個螢幕高, 升高幾倍] */
export const ON = { from: 1.772, full: 1.836, up: 1.796 };
export function onward(p, t = 0, a = 1.6) {
  const d = p - ON.from, L = ON.full - ON.from, v = a < .9 ? 1.9 * a : 1.18 * a, k = clamp((p - ON.up) / (2 - ON.up), 0, 1);
  return d <= 0 ? [0, 0] : [v * (d < L ? d * d / 2 / L : d - L / 2) + .5 * a * t * t / (t + .2), .40 * k * k * (1.55 - .55 * k) + 1.5 * t * t / (t + .2)];
}

/* 一站的文字大約多高（css px）：way.css 的字級和 u 的關係 */
export const textH = u => 18 + Math.max(28, 40 * u) + 12 + Math.max(15, 17 * u) * 1.5 + 8 + 2 * 1.75 * Math.max(13.5, 14.5 * u) + 12 + Math.max(12, 13 * u) * 2.0;   /* 最後一行是小標籤 */

export const titleH = u => { const f = Math.max(36, 56 * u); return Math.max(11, 11.5 * u) * 2.6 + f * 3.48 + Math.max(16, 20.5 * u) * 1.5 + Math.max(13.5, 14.5 * u) * 5.4 + 8; };

/* 平滑曲線（和 index-v3 同一種），等距取點 */
function smoothPath(P, n = 40) {
  const out = [];
  for (let i = 0; i < P.length - 1; i++) {
    const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
    const a = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], b = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    for (let k = i ? 1 : 0; k <= n; k++) { const t = k / n, u = 1 - t, A = u * u * u, B = 3 * u * u * t, C = 3 * u * t * t, D = t * t * t; out.push([A * p1[0] + B * a[0] + C * b[0] + D * p2[0], A * p1[1] + B * a[1] + C * b[1] + D * p2[1]]); }
  }
  return out;
}

export function plan(w, h) {
  const a = w / h, kind = a < .9 ? "tall" : h < 480 ? "low" : "wide", vw = a / 100;
  /* un：某個 pan 的時候，螢幕上 (sx, sy)（以螢幕高度算）是水面的哪一點 */
  const un = (sx, sy, pan) => pan + a / 2 + (sx - a / 2) / persp(sy);
  const px = 1 / h;                       // 一個 css px
  let u, r, ring, X, Y, side, pans, title, before, after, knee = [], mid = false;
  if (kind === "wide") {                  // 圖二的構圖：40 / 71 / 102 / 133 vw
    u = clamp(Math.min(w / 1600, h / 900), .7, 1.6);
    r = 76 * u * px; ring = 100 * u * px;
    Y = [.535, .44, .525, .43];
    /* 矮的螢幕：照片在下、字在上的那兩站往下讓一點，標題才不會碰到上面那一排按鈕 */
    const bar = w >= 2200 && h >= 1100 ? 116 : w <= 920 ? 94 : 98;   /* 上面那條橫線的位置（#ui 的 --top、--bar） */
    const need = (bar + 24 + 112 * u + textH(u)) * px, low = Math.max(0, need - .44); Y = [Y[0] + low * .35, Y[1] + low, Y[2] + low * .4, Math.max(Y[3], need)];
    const most = 1 - (28 + 112 * u + textH(u)) * px; Y[0] = Math.min(Y[0], most); Y[2] = Math.min(Y[2], most);   /* 最下面一行離底邊至少 28 px */
    side = ["below", "above", "below", "above"];
    /* 照圖二：第一個畫面 40／71 vw；窄的螢幕把研究往右讓一點，標題才不會碰到照片，右邊的字也不會被切到 */
    const fit = a - (24 + 212 * Math.max(.93, u)) * px, kR = Math.max(40 * vw, (Math.max(.06 * w, 94) + 372 * Math.max(.93, u) + 18) * px + ring), kT = Math.min(Math.max(71 * vw, kR + 26 * vw), fit), kD = Math.min(80 * vw, fit), kP = Math.min(80.5 * vw, fit);
    const p1 = Math.max(22 * vw, kT - 49 * vw), p2 = p1 + kD - 49.5 * vw; pans = [0, 0, p1, p2, p2 + kP - 50 * vw]; const at = [kR, kT, kD, kP];
    const tH = titleH(u) * px, top = Math.min(.195, Math.max((bar + 26) * px, .575 - tH)), under = top + tH + 22 * px;
    title = { sx: Math.max(6 * vw, 94 * px), x: un(Math.max(6 * vw, 94 * px), .4, 0), y: top, w: Math.min(.25 * w, 400 * Math.max(1, u)) * px, h: titleH(u) * px };
    /* 路從標題那一塊的下面過，不穿過字 */
    if (under > .57) { const kx = Math.min(33 * vw, title.sx + 335 * Math.max(.957, u) * px); knee[0] = [un(kx, under, 0), under]; }
    before = [-4 * vw, .735]; after = [178 * vw, .52];
    /* 前兩站的位置照第一個畫面（圖二），後兩站照路上的間距 */
    X = at.map((x, i) => un(x, Y[i], [0, 0, p1, p2][i]));
  } else if (kind === "tall") {           // 直的手機：一撥一站，照片在上、文字在下
    u = clamp(Math.min(w / 390, h / 844), .84, 1.7);
    r = 80 * u * px; ring = 104 * u * px;
    const g = 1.12 * a; Y = [.385, .365, .385, .365]; side = ["below", "below", "below", "below"];
    pans = [0, 1, 2, 3, 4].map(k => k * g);
    mid = MID(); X = pans.slice(1).map((p, i) => un(mid ? .5 * a : .075 * a + ring + .01, Y[i], p)); if (mid) X[3] += onward(1.8, 0, a)[0];   /* 最後一站停下來時鏡頭已經往前走了一點點，先補回來 */
    title = { sx: .075 * a, x: un(.075 * a, .35, 0), y: .2, w: .85 * a, h: 345 * u * px };
    before = [-.3 * a, .88]; after = [pans[4] + 1.9 * a, .4];
    if (mid) Object.assign(title, { sx: .5 * a, x: un(.5 * a, .35, 0), y: .5 - (3 + 186 * u) * px /* 上下也在正中間 */ });
    knee[0] = [un(.88 * a, .64, 0), title.y + title.h + .025];
  } else {                                // 橫的手機：一撥一站，照片在左、文字在右
    u = clamp(h / 390, .84, 1.2);
    r = 66 * u * px; ring = 88 * u * px;
    const g = .92 * a; Y = [.56, .5, .56, .5]; side = ["right", "right", "right", "right"];
    pans = [0, 1, 2, 3, 4].map(k => k * g);
    X = pans.slice(1).map((p, i) => un(.31 * a, Y[i], p));
    title = { sx: .11 * a, x: un(.11 * a, .4, 0), y: .18, w: .5 * a, h: 245 * u * px };
    before = [-.1 * a, .95]; after = [pans[4] + 1.6 * a, .95];
    /* 照片在左、字在右：路從字的下面繞過去 */
    knee = pans.map((p, k) => [un((k ? .62 : .34) * a, .92, p), .92]);
  }
  const ids = ["research", "technology", "discipline", "partnership"], total = pans[4];
  const stops = X.map((x, i) => ({ id: ids[i], n: i + 1, x, y: Y[i], r, ring, side: side[i], isle: mid ? un(.075 * a + ring + .01, Y[i], pans[i + 1]) : x }));   /* isle：島照原本的位置擺，不跟著照片移到中間 */
  const path = smoothPath([before, ...stops.flatMap((s, i) => knee[i] ? [knee[i], [s.x, s.y]] : [[s.x, s.y]]), ...knee[4] ? [knee[4]] : [], after]);
  /* 字在讀的時候佔的地方（水面上的座標）：島、浪花、海鷗要讓開。[x0, y0, x1, y1] */
  const boxes = [[un(title.sx - (mid ? title.w / 2 : 0), .5, 0), title.y - .02, un(title.sx + (mid ? title.w / 2 : kind === "wide" ? 370 * Math.max(.88, u) * px : title.w), .5, 0), title.y + title.h + .02],
    ...stops.map((s, i) => { const p = pans[i + 1], t = textH(u) * px, gx = kind === "low" ? ring + 38 * px : kind === "wide" ? -64 * u * px : mid ? -135 * u * px : -r, y0 = s.side === "below" ? s.y + ring + 12 * u * px : s.side === "above" ? s.y - ring - 12 * u * px - t : s.y - t / 2; return [s.x + gx - .01, y0 - .02, s.x + gx + (22 + 245 * Math.max(.93, u)) * px, y0 + t + .02]; })];
  /* 沿路的長度，畫點線用（一樣以螢幕高度算） */
  let L = 0; const line = path.map((p, i) => { if (i) L += Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1]); return [p[0], p[1], L]; });
  const curve = x => { let lo = 0, hi = path.length - 1; if (x <= path[0][0]) return path[0][1]; if (x >= path[hi][0]) return path[hi][1]; while (hi - lo > 1) { const m = lo + hi >> 1; path[m][0] < x ? lo = m : hi = m; } const p = path[lo], q = path[hi]; return p[1] + (q[1] - p[1]) * (x - p[0]) / Math.max(1e-6, q[0] - p[0]); };
  return {
    w, h, a, kind, mid, u, stops, title, boxes, path, line, length: L, curve, un, persp,
    ways: pans.map(p => p / total),       // 每一站讀的時候，way 是多少（wide：標題和第一站在同一個畫面）
    rests: kind === "wide" ? [0, pans[2] / total, pans[3] / total, 1] : pans.map(p => p / total),   // 可以停的地方，不重複
    pan: way => clamp(way, -1, 2) * total, total,
    from: before[0], to: after[0],
    /* 參考答案：水面上的一點在螢幕哪裡（css px） */
    place: (x, y, way, out = [0, 0]) => { out[0] = w / 2 + ((x - way * total) * h - w / 2) * persp(y); out[1] = y * h; return out; }
  };
}
export default plan;
