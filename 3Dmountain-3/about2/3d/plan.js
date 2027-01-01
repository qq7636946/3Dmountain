/* 內頁的路(2026-12-29,about2):鏡頭走首頁山道(index3)那一條線,每一站往旁邊讓一點、轉一點頭,給水滴和字留位置。
   水滴怎麼一路走過來(high、side 兩條曲線)、開場那顆帶路的水滴,節奏和 about.html 一樣。
   單位:走過的長度,1 大約 1 公尺多。站的位置在 stations.js。 */
import { WIDE, TALL } from "./track.js";
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, near = (dt, k) => 1 - Math.exp(-dt * k);
const DEG = Math.PI / 180;

/* 橫的畫面、直的畫面各一套:r 球的半徑、d 這個半徑是站在多遠看的(近一點的站跟著縮,每一站看起來一樣大)、text 字離球多遠(幾個半徑)、pass 過站以後往外讓多少
   picture:第一張圖的寬高比。畫面比它寬的時候上下會裁掉,鏡頭跟著裁,所以圖和 3D 永遠對得上
   high/side:左邊一欄是還差幾站(-1=前一站、0=到站),右邊是比水平線高多少、往自己那一邊偏多少(半個畫面高=1):
   lead 是開場那顆：2027-01-01 一開始就在畫面正中央（鏡頭抬頭 .0908，換算是比水平線高 .164），和 play-invest 同一個位置。手機是 .244（畫面高的 46%）：瀏覽器上下列在的時候，看得到的正中央。
   先在水平線上一小顆,前一顆走掉的時候升到半空,再一邊變大一邊慢慢降到眼前。全部只跟捲動有關,手停它就停 */
export const VIEW = {
  wide: { r: .60, d: 4, text: 1.52, pass: 1.7, picture: 2.4,
    lead: { d: 4.10, r: .34, y: .67, far: 7.0, high: [[-1, .164], [-.76, .168], [-.60, .180], [-.47, .203], [-.36, .225], [-.26, .235], [-.14, .222], [0, .19]], side: [[-1, 0], [-.72, -.035], [-.5, .02], [-.36, .10], [-.24, .16], [-.12, .31], [0, .47]] },
    high: [[-3, .01], [-2.05, .08], [-1.75, .11], [-1.5, .17], [-1.22, .26], [-1, .30], [-.78, .30], [-.55, .26], [-.3, .205], [0, .19]],
    side: [[-3, -.06], [-2, -.05], [-1.5, 0], [-1, 0], [-.7, .06], [-.4, .27], [0, .47]] },
  tall: { r: .49, d: 4.2, text: .55, pass: 1.15, picture: .75,
    lead: { d: 4.10, r: .345, y: .67, far: 7.0, high: [[-1, .244], [-.76, .248], [-.60, .262], [-.47, .285], [-.36, .312], [-.26, .338], [-.14, .343], [0, .32]], side: [[-1, 0], [-.72, -.03], [-.5, .06], [-.36, .20], [-.24, .24], [-.12, .15], [0, .06]] },
    high: [[-3, .01], [-2.05, .05], [-1.75, .10], [-1.5, .20], [-1.22, .33], [-1, .38], [-.78, .38], [-.55, .36], [-.3, .33], [0, .32]],
    side: [[-3, -.04], [-2, -.04], [-1.5, .10], [-1, .27], [-.7, .25], [-.4, .15], [0, .06]] }
};
/* 照著幾個點走的平滑曲線:不會衝過頭 */
export function curve(K) {
  const n = K.length, d = [], m = [], h = i => K[i + 1][0] - K[i][0]; for (let i = 0; i < n - 1; i++) d[i] = (K[i + 1][1] - K[i][1]) / h(i); m[0] = m[n - 1] = 0; for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 3 * (h(i - 1) + h(i)) / ((2 * h(i) + h(i - 1)) / d[i - 1] + (h(i) + 2 * h(i - 1)) / d[i]);
  return x => { if (x <= K[0][0]) return K[0][1]; if (x >= K[n - 1][0]) return K[n - 1][1]; let i = 0; while (x > K[i + 1][0]) i++; const w = h(i), t = (x - K[i][0]) / w, t2 = t * t, t3 = t2 * t; return K[i][1] * (2 * t3 - 3 * t2 + 1) + m[i] * w * (t3 - 2 * t2 + t) + K[i + 1][1] * (3 * t2 - 2 * t3) + m[i + 1] * w * (t3 - t2); };
}

export function createPlan({ layout, view = VIEW.wide }) {
  const tall = view === VIEW.tall, R = tall ? TALL : WIDE, { from, end, st } = layout, stops = st.length, last = R.length - 1;
  /* 每一站的橫移 c、轉頭 a(度),中間平順接過去;離開山道以後回到原本那條線 */
  const K = [[from - 6, layout.c0 || 0, layout.a0 || 0], [from + 3, layout.c0 || 0, layout.a0 || 0], ...st.map(q => [q.u, q.c || 0, q.a || 0]), ...(layout.out || [[Math.min(end - 4, st[stops - 1].u + 12), 0, 0]]), [end + 60, 0, 0]];      /* out:最後一站以後,爬上去看海那一段 */
  const track = (u, k) => { let i = 0; while (i < K.length - 2 && u > K[i + 1][0]) i++; const a = K[i], b = K[i + 1]; return mix(a[k], b[k], ss(a[0], b[0], u)); };
  const N = Math.min(last, Math.ceil((end + 4) * 2)), col = k => Float64Array.from({ length: N + 1 }, (_, i) => R[i][k]), P = col(0), X = col(1), Y = col(2), Z = col(3), W = col(4), T = col(5), F = col(6), blur = (a, times) => { for (let r = 0; r < times; r++) { const c = a.slice(); for (let k = 1; k < N; k++) a[k] = (c[k - 1] + 2 * c[k] + c[k + 1]) / 4; } };
  const side = Float64Array.from({ length: N + 1 }, (_, i) => track(i / 2, 1)), turn = Float64Array.from({ length: N + 1 }, (_, i) => track(i / 2, 2) * DEG); blur(side, 8); blur(turn, 8);
  for (let i = 0; i <= N; i++) { X[i] += Math.cos(W[i]) * side[i]; Z[i] += Math.sin(W[i]) * side[i]; } for (let i = 0; i <= N; i++) W[i] += turn[i];
  const pick = (a, u) => { const s = clamp(u * 2, 0, N), i = Math.min(N - 1, s | 0), t = s - i, p1 = a[i], p2 = a[i + 1], p0 = a[Math.max(0, i - 1)], p3 = a[Math.min(N, i + 2)]; return p1 + .5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0))); };
  const pose = (u, o = {}) => { o.x = pick(X, u); o.y = pick(Y, u); o.z = pick(Z, u); o.yaw = pick(W, u); o.pitch = pick(T, u); o.fov = pick(F, u); o.p = pick(P, u); o.u = u; return o; };
  /* 上下的視角:畫面比第一張圖寬,就跟著圖一起裁 */
  const lens = (aspect, fov) => 2 * Math.atan(Math.tan(fov * DEG / 2) * Math.min(1, view.picture / aspect)) / DEG;

  /* 水滴:停下來的時候要在畫面哪裡(x 左右,半個畫面高=1;d 多遠),倒推它在河上的位置;高度照 high 那條曲線的最後一點 */
  const high = curve(view.high), wide = curve(view.side), top = view.high[view.high.length - 1][1], half = p => Math.tan(p.fov * DEG / 2);
  const balls = st.map((q, i) => { const p = pose(q.u), th = half(p), x = q.x * th * q.d, r = q.r || view.r * q.d / view.d; return { i, u: q.u, d: q.d, r, th, side: q.side || Math.sign(q.x) || 1, x: p.x + Math.sin(p.yaw) * q.d + Math.cos(p.yaw) * x, y: Math.max(p.y + (q.y ?? top) * th * q.d, r + .14), z: p.z - Math.cos(p.yaw) * q.d + Math.sin(p.yaw) * x }; });
  /* 走到第幾站(0=第一站,可以有小數) */
  const entry = Math.min(9.5, (st[0].u - from) / 2.65);
  const step = i => i < 1 ? entry : st[i].u - st[i - 1].u, stage = u => { if (u <= st[0].u) return (u - st[0].u) / entry; for (let i = 1; i < stops; i++) if (u <= st[i].u) return i - 1 + (u - st[i - 1].u) / step(i); return stops - 1 + (u - st[stops - 1].u) / 9.5; };
  /* 鏡頭在 u(姿勢 p)的時候,第 i 顆在哪裡、長多大。遠的時候照曲線排在畫面裡,走近了慢慢接到河上固定的那一點;過站以後完全不動,讓鏡頭從它旁邊擦過去。
     第一顆就是開場那顆透明水滴:它不沉、不換,先往前飄帶路,再停下來等鏡頭;o.fill 是裡面的圖出來多少 */
  const L = view.lead, leadHigh = curve(L.high), leadSide = curve(L.side), e0 = (st[0].u - from) / entry;
  function lead(u, p, o) {
    const b = balls[0], th = half(p), k = clamp((u - st[0].u) / (st[0].u - from), -1, 0), e = k * e0, w = 1 - ss(-.36, -.04, k), t = 1 + k, far = mix(L.d, L.far, ss(0, .60, t)), D = mix(b.d + b.u - u, far, 1 - ss(.50, .72, t)), s = b.side * leadSide(k) * th * D, c = Math.cos(p.yaw), q = Math.sin(p.yaw);
    o.e = e; o.r = mix(L.r, b.r, ss(.05, .80, t)); o.fill = ss(.34, .74, t); o.x = mix(b.x, p.x + q * D + c * s, w); o.z = mix(b.z, p.z - c * D + q * s, w); o.y = Math.max(o.r + .14, mix(p.y + leadHigh(k) * th * D, b.y, ss(-.2, 0, k))); return o;
  }
  function place(i, u, p, o = {}) {
    if (!i && u < st[0].u) return lead(u, p, o); o.fill = 1;
    const b = balls[i], th = half(p), e = stage(u) - i, w = 1 - ss(-.70, 0, e), D = b.d + b.u - u; o.e = e; o.r = b.r * ss(-2.5, -1.9, e);
    if (e >= 0) {      /* 擦過去:一定從自己那一邊出去。鏡頭剛好往它那邊轉的時候,往外讓一點,不會橫過畫面、蓋到字 */
      const c = Math.cos(p.yaw), k = Math.sin(p.yaw), out = b.side * ((b.x - p.x) * c + (b.z - p.z) * k), need = b.r * mix(Math.abs(st[i].x * b.th * b.d) / b.r, view.pass, ss(0, .22, e)), gap = need - out, h = .5 * (gap + Math.sqrt(gap * gap + .04)) * ss(0, .16, e) * b.side; o.x = b.x + c * h; o.z = b.z + k * h; o.y = b.y; return o; }
    const s = b.side * wide(e) * th * D, c = Math.cos(p.yaw), k = Math.sin(p.yaw); o.x = mix(b.x, p.x + k * D + c * s, w); o.z = mix(b.z, p.z - c * D + k * s, w); o.y = Math.max(o.r * .5 + .16, mix(p.y + high(e) * th * D, b.y, ss(-.5, 0, e))); return o;
  }
  return { layout, view, stops, from, end, stage, place, at: i => st[i].u, pose, lens, balls };
}

/* 第幾站 → 河上的位置:站和站之間等速(快慢全部交給 engine.js 的 glide,和 play-invest-2 一樣),經過一站的時候兩邊的速度接得起來。q 用 page.js 的尺 */
export function pacing(plan, SQ) {
  const n = plan.stops, Y = [plan.from, ...Array.from({ length: n }, (_, i) => plan.at(i)), plan.end], d = Y.slice(1).map((y, i) => y - Y[i]), m = Y.map((_, i) => i === 0 ? d[0] : i > n ? d[n] : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return q => { const s = clamp(SQ(q), 0, n + 1), i = Math.min(n, Math.floor(s)), t = s - i, t2 = t * t, t3 = t2 * t; return Y[i] * (2 * t3 - 3 * t2 + 1) + m[i] * (t3 - 2 * t2 + t) + Y[i + 1] * (3 * t2 - 2 * t3) + m[i + 1] * (t3 - t2); };
}
