/* 四條河到外海：鏡頭的路（2026-12-25）
   前半（p 0–.55）：貼著河面往前，再從岩壁中間升起、向右繞一個弧到俯視圖。每一點都寫明 p，中間用一條兩階連續的曲線接起來：
   河面上每一格走一樣遠；升起時一邊往前一邊變高，先把速度帶上去，到俯視圖才慢慢停。這些點是算出來的（河道裡彎得最少的一條線），不要單獨改一個。
   後半（p .55–1）：地圖、四張卡片、出海，和之前一模一樣。有 p 的是「站」：到站慢下來、離站再加速；沒有 p 的只是路過。
   cam 鏡頭、at 看哪裡、fov 視角、day 山道 0 → 高地 1、pool 光池中心 x,z,半徑、blur 四周模糊、side 畫面往右讓多少（左邊放卡片）、tall 直式手機用的位置 */
/* 兩半接起來的地方（p .55）：速度、每個量往哪裡走、彎多少。前半照這個收尾，後半照這個開始，接縫看不出來 */
const JOIN = {
  wide: { m: 2.29184132, v: [-25.3464985, 28.5338052, 26.5082746, 0.0048566, -0.0302854, 0.1637691, -6.4024934], M: [-170.2751966, -384.4641264, -326.3665652, 0.099842, 1.4310992, -4.2392238, 6.1822901] },
  tall: { m: 3.11239515, v: [-19.8191783, 62.3998185, 5.8040771, 0.009586, 0.0261107, 0.2371888, -4.5597146], M: [-91.3052288, -479.8711074, -101.4437776, 0.0243543, 1.397602, -3.1856833, 2.4572122] }
};
export const KEYS = [
  { p: 0, cam: [-55.46, .86, 125.29], at: [-47.91, 2.13, 113.57], fov: 58, day: 0, pool: [-48, 114, 60], blur: .05 },
  { p: .028, cam: [-52.6, .8, 119.89], at: [-44.38, 2.07, 108.64], fov: 57.5, day: 0, pool: [-44, 109, 60], blur: .05 },
  { p: .056, cam: [-48.16, .75, 115.63], at: [-40.95, 2.02, 103.69], fov: 57.1, day: 0, pool: [-41, 104, 60], blur: .05 },
  { p: .084, cam: [-43.93, .71, 111.16], at: [-40.17, 1.98, 97.73], fov: 56.6, day: 0, pool: [-40, 98, 60], blur: .05 },
  { p: .112, cam: [-42.01, .67, 105.41], at: [-42.13, 1.94, 91.47], fov: 56.1, day: 0, pool: [-42, 91, 60], blur: .05 },
  { p: .14, cam: [-44.06, .65, 99.66], at: [-44.62, 1.92, 85.73], fov: 55.9, day: 0, pool: [-45, 86, 60], blur: .05 },
  { p: .168, cam: [-46.55, .64, 94.06], at: [-43.4, 1.9, 80.48], fov: 55.8, day: 0, pool: [-43, 80, 60], blur: .05 },
  { p: .196, cam: [-45.03, .62, 88.27], at: [-37.68, 1.89, 76.43], fov: 55.7, day: 0, pool: [-38, 76, 60], blur: .05 },
  { p: .224, cam: [-40.4, .63, 84.24], at: [-31.83, 1.9, 73.24], fov: 55.6, day: 0, pool: [-32, 73, 60], blur: .05 },
  { p: .252, cam: [-35.37, .65, 80.67], at: [-28.84, 1.91, 68.35], fov: 55.5, day: 0, pool: [-29, 68, 60], blur: .05 },
  { p: .28, cam: [-31.98, .66, 75.66], at: [-28.7, 1.93, 62.11], fov: 55.4, day: 0, pool: [-29, 62, 60], blur: .05 },
  { p: .308, cam: [-32.54, .67, 69.57], at: [-29.76, 1.94, 55.9], fov: 55.3, day: 0, pool: [-30, 56, 60], blur: .05 },
  { p: .336, cam: [-33.48, .68, 63.49], at: [-27.46, 1.94, 50.92], fov: 55.2, day: 0, pool: [-27, 51, 60], blur: .05 },
  { p: .365, cam: [-30.44, .87, 57.83], at: [-20.68, 2.1, 47.86], fov: 55, day: 0, pool: [-21, 48, 60], blur: .05 },
  { p: .3792, cam: [-27.07, 1.35, 55.33], at: [-15.71, 2.62, 46.05], fov: 54.8, day: 0, pool: [-16, 46, 60], blur: .05, tall: { cam: [-27.04, 1.39, 55.31], at: [-15.73, 2.7, 46.06], fov: 54.8 } },
  { p: .3935, cam: [-23.32, 2.89, 53.03], at: [-9.45, 3.97, 42.91], fov: 54.2, day: 0, pool: [-9, 43, 60], blur: .04, tall: { cam: [-23.15, 3.15, 52.93], at: [-9.18, 4.24, 42.76], fov: 54.1 } },
  { p: .4077, cam: [-19.17, 6.17, 51.16], at: [-1.42, 5.86, 37.55], fov: 53, day: .005, pool: [-1, 37, 60], blur: .04, tall: { cam: [-18.7, 7.26, 51.03], at: [.07, 6.11, 36.41], fov: 53 } },
  { p: .4219, cam: [-14.41, 11.34, 50.26], at: [8.21, 7.51, 29], fov: 51.5, day: .036, pool: [8, 25, 59], blur: .04, tall: { cam: [-13.9, 14.66, 50.24], at: [11.42, 7.09, 25.8], fov: 51 } },
  { p: .4362, cam: [-9.18, 18.85, 51.02], at: [17.53, 8.46, 17.03], fov: 49.5, day: .133, pool: [14, 10, 57], blur: .05, tall: { cam: [-8.92, 27.04, 50.79], at: [21.75, 6.64, 11.04], fov: 48.5 } },
  { p: .4504, cam: [-4.17, 29.43, 53.93], at: [23.22, 8.53, 3.65], fov: 47.2, day: .287, pool: [15, -3, 55], blur: .10, tall: { cam: [-3.91, 46.17, 52.21], at: [26.61, 4.78, -4.4], fov: 46.1 } },
  { p: .4646, cam: [.09, 41.27, 58.1], at: [23.95, 6.74, -8.11], fov: 45, day: .519, pool: [12, -11, 52], blur: .20, tall: { cam: [.11, 68.78, 54.07], at: [25.3, .92, -16.17], fov: 43.9 } },
  { p: .4788, cam: [3.05, 53.27, 63.34], at: [20.98, 3.94, -15.61], fov: 43.1, day: .723, pool: [7, -14, 50], blur: .32, tall: { cam: [2.42, 93.65, 56.67], at: [20.87, -3.1, -24.05], fov: 41.9 } },
  { p: .4931, cam: [4, 67.56, 71.72], at: [15.24, 2.2, -17.93], fov: 41.1, day: .887, pool: [4, -15, 48], blur: .43, tall: { cam: [3.47, 127.81, 61.65], at: [14.78, -2.76, -26.83], fov: 40.1 } },
  { p: .5073, cam: [3.31, 81.87, 81.41], at: [8.38, .93, -16.91], fov: 39.1, day: .968, pool: [2, -14, 46], blur: .51, tall: { cam: [3.63, 165.57, 67.88], at: [8.48, -1.11, -24.36], fov: 38.6 } },
  { p: .5215, cam: [2.02, 90.67, 87.78], at: [3.53, -0, -15.42], fov: 37.9, day: 1, pool: [2, -14, 46], blur: .56, tall: { cam: [2.9, 189.92, 71.86], at: [4.24, -.91, -21.74], fov: 37.7 } },
  { p: .5358, cam: [.87, 94.52, 90.74], at: [1.11, -.2, -14.49], fov: 37.3, day: 1, pool: [2, -14, 46], blur: .59, tall: { cam: [1.89, 200.77, 73.49], at: [2.07, -.6, -21.32], fov: 37.2 } },
  { p: .55, cam: [0, 96, 92], at: [0, 0, -14], fov: 37, day: 1, pool: [2, -14, 46], blur: .6, join: JOIN.wide, tall: { cam: [1, 205, 74], at: [1, 0, -22], blur: .4, join: JOIN.tall } },
  { p: .65, cam: [-52, 28, 36], at: [-50, 0, -16], fov: 34, day: 1, pool: [-46, -14, 26], blur: 1, side: .15 },
  { cam: [-30, 40, 46], at: [-27.5, 0, -8], fov: 35, day: 1, pool: [-20, -14, 32], blur: .9, side: .08 },
  { cam: [28, 42, 46], at: [30.9, 0, -10], fov: 35, day: 1, pool: [32, -14, 32], blur: .9, side: .08 },
  { p: .745, cam: [53, 28, 31], at: [56, 0, -18], fov: 34, day: 1, pool: [58, -14, 26], blur: 1, side: .15 },
  { cam: [39, 32, 39], at: [37, 0, -12], fov: 34, day: 1, pool: [38, -10, 28], blur: 1, side: .15 },
  { p: .82, cam: [23, 26, 45], at: [17, 0, -5], fov: 34, day: 1, pool: [18, -6, 25], blur: 1, side: .15 },
  { cam: [-6, 32, 40], at: [-3, 0, -8], fov: 34, day: 1, pool: [-2, -8, 28], blur: 1, side: .15 },
  { p: .9, cam: [-34, 25, 18], at: [-16, 0, -17], fov: 34, day: 1, pool: [-14, -14, 25], blur: 1, side: .15 },
  { cam: [-26, 31, 7], at: [-11, 0, -31], fov: 40, day: 1, pool: [-8, -34, 40], blur: .8, side: .06 },
  { cam: [-10, 45, -7], at: [-1, 0, -53], fov: 48, day: 1, pool: [0, -50, 60], blur: .7, tall: { cam: [-9, 68, 8], at: [-1, 0, -50], fov: 46 } },
  { cam: [2, 56, -44], at: [6.5, 0, -88], fov: 45, day: 1, pool: [6, -96, 70], blur: .5, tall: { cam: [2, 72, -42], at: [6.5, 0, -92] } },
  { p: 1, cam: [11, 60, -86], at: [18, 0, -112], fov: 42, day: 1, pool: [17, -114, 80], blur: .4, tall: { cam: [11, 70, -86], at: [18, 0, -116] } }
];

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), PACE = .2, MEET = .55;   /* PACE：到站時剩下幾成速度，不會整個停住 */
const C2 = ["x", "y", "z", "yaw", "pitch", "far", "fov"], C1 = ["day", "blur", "side", "px", "pz", "pr"];

/* 三次曲線（兩階都連續）：解出每一點的彎度。s 給定最後一點的斜率，m 給定第一點的彎度；沒給就是自然收尾 */
function bend(u, y, s = null, m = 0) { const n = u.length, M = new Float64Array(n), c = new Float64Array(n), d = new Float64Array(n); d[0] = m; for (let i = 1; i < n - 1; i++) { const a = u[i] - u[i - 1], b = u[i + 1] - u[i], w = 2 * (a + b) - a * c[i - 1]; c[i] = b / w; d[i] = (6 * ((y[i + 1] - y[i]) / b - (y[i] - y[i - 1]) / a) - a * d[i - 1]) / w; } if (s !== null) { const h = u[n - 1] - u[n - 2]; M[n - 1] = (6 * (s - (y[n - 1] - y[n - 2]) / h) / h - d[n - 2]) / (2 - c[n - 2]); } for (let i = n - 2; i > 0; i--) M[i] = d[i] - c[i] * M[i + 1]; M[0] = m; return M; }
/* 不會衝過頭的斜率：光、模糊這些值用 */
function calm(u, y) { const n = u.length, m = new Float64Array(n), s = i => (y[i + 1] - y[i]) / (u[i + 1] - u[i]); for (let i = 1; i < n - 1; i++) { const a = s(i - 1), b = s(i), p = u[i] - u[i - 1], q = u[i + 1] - u[i]; m[i] = a * b <= 0 ? 0 : (p + q) * 3 / ((2 * q + p) / a + (q + 2 * p) / b); } return m; }
/* 一段路：u 是曲線的刻度 */
function piece(u, K, B, G) { return (q, o) => { let i = 0; while (i < u.length - 2 && q > u[i + 1]) i++; const h = u[i + 1] - u[i], b = (q - u[i]) / h, a = 1 - b, A = K[i], Z = K[i + 1], e = (a * a * a - a) * h * h / 6, f = (b * b * b - b) * h * h / 6;
  for (let j = 0; j < 7; j++) { const k = C2[j]; o[k] = a * A[k] + b * Z[k] + e * B[j][i] + f * B[j][i + 1]; } o.far = Math.exp(o.far);
  const h0 = 1 - b * b * (3 - 2 * b); for (let j = 0; j < 6; j++) { const k = C1[j]; o[k] = A[k] * h0 + Z[k] * (1 - h0) + h * b * a * (a * G[j][i] - b * G[j][i + 1]); } return o; }; }

export function createRoute(keys = KEYS, lean = [.23, .035]) {
  const K = keys.map(k => { const [x, y, z] = k.cam, X = k.at[0] - x, Y = k.at[1] - y, Z = k.at[2] - z, l = Math.hypot(X, Y, Z); return { p: k.p, x, y, z, yaw: Math.atan2(X, -Z), pitch: Math.asin(Y / l), far: Math.log(l), fov: k.fov, day: k.day, blur: k.blur, side: k.side || 0, px: k.pool[0], pz: k.pool[1], pr: k.pool[2] }; });
  const at = K.findIndex(k => k.p === MEET), J = keys[at].join, F = K.slice(0, at + 1), R = K.slice(at);
  /* 前半：刻度就是 p */
  const up = F.map(k => k.p), front = piece(up, F, C2.map((k, j) => bend(up, F.map(q => q[k]), J.v[j] * J.m)), C1.map(k => calm(up, F.map(q => q[k]))));
  /* 後半：每一段的長短＝移動多少（離得越遠、看起來動得越慢）加上轉了多少；站與站之間先加速再減速，加速度也是連續的 */
  const u = [0]; for (let i = 1; i < R.length; i++) { const a = R[i - 1], b = R[i], near = Math.exp((a.far + b.far) / 2); u[i] = u[i - 1] + Math.hypot(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) / near, (b.yaw - a.yaw) * .7, (b.pitch - a.pitch) * .7) + .02; }
  const back = piece(u, R, C2.map((k, j) => bend(u, R.map(q => q[k]), null, J.M[j])), C1.map(k => calm(u, R.map(q => q[k]))));
  const S = R.map((k, i) => ({ p: k.p, u: u[i] })).filter(k => k.p != null), rate = i => (S[i + 1].u - S[i].u) / (S[i + 1].p - S[i].p), m = S.map((s, i) => i ? PACE * Math.min(rate(i - 1), rate(Math.min(S.length - 2, i))) : J.m);
  function where(p) { let i = 0; while (i < S.length - 2 && p > S[i + 1].p) i++; const a = S[i], b = S[i + 1], L = b.p - a.p, t = clamp((p - a.p) / L), D = b.u - a.u, r = m[i] * L, s = m[i + 1] * L; return a.u + t * (r + t * t * (10 * D - 6 * r - 4 * s + t * (8 * r + 7 * s - 15 * D + t * (6 * D - 3 * r - 3 * s)))); }
  /* 水滴沉下去以後往上爬：鏡頭慢慢往左下轉一點，讓河裡那道光一直留在畫面裡；到頂之前再轉回來。位置不變，不會碰到山 */
  const w5 = (a, b, p) => { const t = clamp((p - a) / (b - a)); return t * t * t * (t * (t * 6 - 15) + 10); };
  function low(p, o) { front(p, o); const k = w5(.370, .414, p) * (1 - w5(.418, .470, p)); o.yaw -= lean[0] * k; o.pitch -= lean[1] * k; return o; }
  return { K, lean, at(p, o = {}) { p = clamp(p); return p < MEET ? low(p, o) : back(where(p), o); } };
}
