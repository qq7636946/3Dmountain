/* 鏡頭走的線,用「路程 p」查(地形用它判斷哪幾塊看得到)。表在 ../track.js */
import { WIDE, TALL } from "../track.js";
export function pathAt(p, o, tall = false) { const T = tall ? TALL : WIDE, n = T.length - 1; let a = 0, b = n; while (b - a > 1) { const m = a + b >> 1; if (T[m][0] <= p) a = m; else b = m; } const A = T[a], B = T[b], t = Math.min(1, Math.max(0, (p - A[0]) / (B[0] - A[0] || 1))), m = k => A[k] + (B[k] - A[k]) * t; o.x = m(1); o.y = m(2); o.z = m(3); o.yaw = m(4); o.pitch = m(5); o.fov = m(6); return o; }
