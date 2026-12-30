/* 鏡頭的路（四條河帶到大海，2026-12-27）。山道、爬升、四條河總覽（p 0–.55）和海岸以後（p 1.16–2）跟 index-v4 完全一樣，直接拿來用；
   只有中間 .55–1.16 換掉：不停四次，從總覽往右繞，四條河一直在畫面裡，太陽照亮出海口，飛到海上再轉回正面。一鏡到底。
   cam 鏡頭在哪裡、at 看哪裡、fov 視角、day 光；tall 是直的畫面 */
import { KEYS as OLD, END } from "../index-v4/core/route.js";
export { END };
const PASS = { day: 1, pool: [0, -30, 60], blur: .1, side: 0 };
export const SWEEP = [
  { cam: [5, 42.5, 63], at: [1.65, 14.1, -32.82], fov: 49, tall: { cam: [-24, 71, 88], at: [0.56, 21.24, -18.4], fov: 52 } },
  { cam: [33, 43.5, 40], at: [-2.5, 15.72, -43.63], fov: 48, tall: { cam: [14, 67, 62], at: [-2.43, 20.23, -41.76], fov: 51 } },
  { cam: [58, 41.5, 3], at: [-4.07, 15.94, -56.94], fov: 47, tall: { cam: [50, 56, 22], at: [-11.65, 15.54, -56.91], fov: 50 } },
  { cam: [75, 36.5, -40], at: [-5.45, 14.02, -67.7], fov: 45.5, tall: { cam: [75, 44, -28], at: [-8.98, 12.09, -67.16], fov: 49 } },
  { cam: [82.5, 28.5, -80], at: [-0.02, 9.15, -65.45], fov: 44, tall: { cam: [82, 32, -76], at: [-3.82, 6.44, -66.98], fov: 48 } },
  { cam: [67, 17.5, -106], at: [13.7, 4.65, -56.3], fov: 42.5, tall: { cam: [65, 20, -108], at: [11.31, 0.33, -57.93], fov: 47 } }
];
export const make = sweep => { const a = OLD.findIndex(k => k.p === .55), b = OLD.findIndex(k => k.p === 1.16); return [...OLD.slice(0, a + 1), ...sweep.map(k => ({ ...PASS, ...k })), ...OLD.slice(b)]; };
export const KEYS = make(SWEEP);

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), PACE = .2, MEET = .55, SEA = 1.16, EASE = [.30, .34];   /* PACE：到站時剩下幾成速度；EASE：這一鏡頭用多長的路加速、減速，中間等速 */
const C2 = ["x", "y", "z", "yaw", "pitch", "far", "fov"], C1 = ["day", "blur", "side", "px", "pz", "pr"];
function bend(u, y, s = null, m = 0) { const n = u.length, M = new Float64Array(n), c = new Float64Array(n), d = new Float64Array(n); d[0] = m; for (let i = 1; i < n - 1; i++) { const a = u[i] - u[i - 1], b = u[i + 1] - u[i], w = 2 * (a + b) - a * c[i - 1]; c[i] = b / w; d[i] = (6 * ((y[i + 1] - y[i]) / b - (y[i] - y[i - 1]) / a) - a * d[i - 1]) / w; } if (s !== null) { const h = u[n - 1] - u[n - 2]; M[n - 1] = (6 * (s - (y[n - 1] - y[n - 2]) / h) / h - d[n - 2]) / (2 - c[n - 2]); } for (let i = n - 2; i > 0; i--) M[i] = d[i] - c[i] * M[i + 1]; M[0] = m; return M; }
function calm(u, y) { const n = u.length, m = new Float64Array(n), s = i => (y[i + 1] - y[i]) / (u[i + 1] - u[i]); for (let i = 1; i < n - 1; i++) { const a = s(i - 1), b = s(i), p = u[i] - u[i - 1], q = u[i + 1] - u[i]; m[i] = a * b <= 0 ? 0 : (p + q) * 3 / ((2 * q + p) / a + (q + 2 * p) / b); } return m; }
function piece(u, K, B, G) { return (q, o) => { let i = 0; while (i < u.length - 2 && q > u[i + 1]) i++; const h = u[i + 1] - u[i], b = (q - u[i]) / h, a = 1 - b, A = K[i], Z = K[i + 1], e = (a * a * a - a) * h * h / 6, f = (b * b * b - b) * h * h / 6;
  for (let j = 0; j < 7; j++) { const k = C2[j]; o[k] = a * A[k] + b * Z[k] + e * B[j][i] + f * B[j][i + 1]; } o.far = Math.exp(o.far);
  const h0 = 1 - b * b * (3 - 2 * b); for (let j = 0; j < 6; j++) { const k = C1[j]; o[k] = A[k] * h0 + Z[k] * (1 - h0) + h * b * a * (a * G[j][i] - b * G[j][i + 1]); } return o; }; }

export function createRoute(keys = KEYS, lean = [.23, .035], ease = EASE) {
  const K = keys.map(k => { const [x, y, z] = k.cam, X = k.at[0] - x, Y = k.at[1] - y, Z = k.at[2] - z, l = Math.hypot(X, Y, Z); return { p: k.p, x, y, z, yaw: Math.atan2(X, -Z), pitch: Math.asin(Y / l), far: Math.log(l), fov: k.fov, day: k.day, blur: k.blur, side: k.side || 0, px: k.pool[0], pz: k.pool[1], pr: k.pool[2] }; });
  for (let i = 1; i < K.length; i++) { while (K[i].yaw - K[i - 1].yaw > Math.PI) K[i].yaw -= Math.PI * 2; while (K[i].yaw - K[i - 1].yaw < -Math.PI) K[i].yaw += Math.PI * 2; }
  const at = K.findIndex(k => k.p === MEET), J = keys[at].join, F = K.slice(0, at + 1), R = K.slice(at);
  const up = F.map(k => k.p), front = piece(up, F, C2.map((k, j) => bend(up, F.map(q => q[k]), J.v[j] * J.m)), C1.map(k => calm(up, F.map(q => q[k]))));
  const u = [0]; for (let i = 1; i < R.length; i++) { const a = R[i - 1], b = R[i], near = Math.exp((a.far + b.far) / 2); u[i] = u[i - 1] + Math.hypot(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) / near, (b.yaw - a.yaw) * .7, (b.pitch - a.pitch) * .7) + .02; }
  const back = piece(u, R, C2.map((k, j) => bend(u, R.map(q => q[k]), null, J.M[j])), C1.map(k => calm(u, R.map(q => q[k]))));
  const S = R.map((k, i) => ({ p: k.p, u: u[i] })).filter(k => k.p != null), rate = i => (S[i + 1].u - S[i].u) / (S[i + 1].p - S[i].p), m = S.map((s, i) => i ? PACE * Math.min(rate(i - 1), rate(Math.min(S.length - 2, i))) : J.m);
  /* 這一鏡頭的快慢：慢慢加速、等速、慢慢減速（兩頭的速度跟前後接上，加速度也連續） */
  function even(t, D, r, s) { const [a, b] = ease, V = (D - (r * a + s * b) / 2) / (1 - (a + b) / 2), I = x => x * x * x * (1 - x / 2); if (t < a) return r * t + (V - r) * a * I(t / a); let w = (r + V) * a / 2; if (t <= 1 - b) return w + V * (t - a); w += V * (1 - a - b); const x = (t - 1 + b) / b; return w + V * (t - 1 + b) + (s - V) * b * I(x); }
  function where(p) { let i = 0; while (i < S.length - 2 && p > S[i + 1].p) i++; const a = S[i], b = S[i + 1], L = b.p - a.p, t = clamp((p - a.p) / L), D = b.u - a.u, r = m[i] * L, s = m[i + 1] * L; if (a.p === MEET && b.p === SEA) return a.u + even(t, D, r, s); return a.u + t * (r + t * t * (10 * D - 6 * r - 4 * s + t * (8 * r + 7 * s - 15 * D + t * (6 * D - 3 * r - 3 * s)))); }
  const w5 = (a, b, p) => { const t = clamp((p - a) / (b - a)); return t * t * t * (t * (t * 6 - 15) + 10); };
  function low(p, o) { front(p, o); const k = w5(.370, .414, p) * (1 - w5(.418, .470, p)); o.yaw -= lean[0] * k; o.pitch -= lean[1] * k; return o; }
  return { K, lean, at(p, o = {}) { p = clamp(p, 0, END); return p < MEET ? low(p, o) : back(where(p), o); } };
}
