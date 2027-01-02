/* 加入我們的鏡頭（2027-01-02 第二版）：太空看到島 → 飛進頭前溪的河谷 → 兩條溪在眼前匯流 → 穿過雲升到雲上 → 一路拉遠，縮成一整顆地球。
   每一站一組數字；中間照捲動連起來再抹平，一路往同一個方向轉，沒有轉角、不來回。意思見 land.js 的 view。 */
import { land } from "./land.js?v=2";
const RAD = Math.PI / 180, R0 = 637.1;
/* 從「鏡頭在哪、看哪裡」換成「看地面哪一點、多遠」：河口往東 X 公尺、往北 Y 公尺、高 Z 公尺 */
const from = (X, Y, Z, yaw, pitch, fov, off = [0, 0]) => { const e = [(X - 20500) / 1e4, Z / 1e4, -(Y + 24000) / 1e4], far = e[1] / Math.sin(pitch * RAD), c = Math.cos(pitch * RAD), x = e[0] + Math.sin(yaw * RAD) * c * far, z = e[2] - Math.cos(yaw * RAD) * c * far; return { at: [x, (x * x + z * z - e[0] * e[0] - e[2] * e[2]) / 2 / R0, z], far, yaw, pitch, fov, off }; };
const WIDE = [
  { at: [-.73, 0, 10.6], far: 62, yaw: -46, pitch: 32, fov: 34, off: [0, .09] },
  from(24500, -34500, 3600, -36, 14, 42, [.03, 0]),
  from(21500, -22500, 2900, -31, 15, 42, [-.05, 0]),
  from(24000, -33000, 8600, -28, 27, 42, [-.05, 0]),
  { at: [0, -R0, 0], far: 3950, yaw: -23.4, pitch: 76, fov: 30, off: [0, .105] }];
const TALL = [
  { at: [-.73, 0, 10.6], far: 98, yaw: -16, pitch: 52, fov: 34, off: [.01, .13] },
  from(24500, -34500, 3900, -33, 21, 56, [0, .06]),
  from(21500, -22500, 3300, -31, 22, 56, [0, .08]),
  from(24000, -33000, 9400, -28, 32, 56, [0, .08]),
  { at: [0, -R0, 0], far: 5200, yaw: -23.4, pitch: 76, fov: 30, off: [0, .12] }];
/* 手機橫放：畫面很矮，最後一站地球放右邊、文字放左邊 */
const LOW = [...WIDE.slice(0, 4), { ...WIDE[4], far: 3700, off: [.205, .035] }];
const mix = (a, b, t) => a + (b - a) * t, sat = v => Math.min(1, Math.max(0, v)), ease = (a, b, v) => (v = sat((v - a) / (b - a)), v * v * (3 - 2 * v)), N = 96;   // 一站切 96 格
/* 穿雲：往下飛進河谷之前一次、升到雲上之前一次 */
const fog = m => { const a = (m - .80) / .125, b = (m - 2.50) / .19, x = Math.abs(a) < 1 ? a : Math.abs(b) < 1 ? b : 2; if (x > 1) return [0, 0]; const k = Math.cos(x * Math.PI / 2); return [Math.pow(k, .8), Math.abs(a) < 1 ? -x * 1.5 : x * 1.8]; };
function road(K) {
  const raw = [], n = K.length - 1, pose = m => {
    const i = Math.min(n - 1, Math.max(0, Math.floor(m))), a = K[i], b = K[i + 1], t = m - i, far = a.far * Math.pow(b.far / a.far, t), zoom = Math.abs(Math.log(b.far / a.far)) > .25, s = zoom ? (a.far - far) / (a.far - b.far) : t;
    return [mix(a.at[0], b.at[0], s), mix(a.at[1], b.at[1], s), mix(a.at[2], b.at[2], s), Math.log(far), mix(a.yaw, b.yaw, t), mix(a.pitch, b.pitch, t), mix(a.fov, b.fov, t), mix(a.off[0], b.off[0], t), mix(a.off[1], b.off[1], t)];
  };
  /* 抹平：每一站前後各 0.1 站的轉角磨圓；頭尾對稱延伸，停在那裡的數字不變 */
  const S = N * .055, H = Math.ceil(S * 3); for (let k = -H; k <= n * N + H; k++) { const m = k / N; if (m < 0) { const p = pose(0), q = pose(-m); raw.push(p.map((v, i) => 2 * v - q[i])); } else if (m > n) { const p = pose(n), q = pose(2 * n - m); raw.push(p.map((v, i) => 2 * v - q[i])); } else raw.push(pose(m)); }
  const out = []; for (let k = 0; k <= n * N; k++) { const o = new Float64Array(9); let w = 0; for (let j = -H; j <= H; j++) { const g = Math.exp(-j * j / (2 * S * S)); w += g; for (let i = 0; i < 9; i++) o[i] += raw[k + H + j][i] * g; } out.push(o.map(v => v / w)); }
  return m => { const x = sat(m / n) * n * N, i = Math.min(n * N - 1, Math.floor(x)), t = x - i, v = k => mix(out[i][k], out[i + 1][k], t), lf = v(3), far = Math.exp(lf), pitch = v(5), y = v(1) + far * Math.sin(pitch * RAD), sp = ease(5.5, 7.1, lf);
    return { at: [v(0), v(1), v(2)], far, yaw: v(4), pitch, fov: v(6), off: [v(7), v(8)], mood: [sp, ease(2.5, 3.5, lf) * (1 - sp), ease(.50, .62, y) * (1 - ease(2.6, 3.4, lf)), 1], mist: fog(m) }; };
}
export async function voyage(gl, { phone, step }) {
  const e = await land(gl, { phone, dir: "join-contact/", step }), all = [WIDE, TALL, LOW].map(k => { let r; return m => (r ||= road(k))(m); }); const flat = matchMedia("(max-height: 520px) and (min-aspect-ratio: 1/1)"); let way = all[phone ? 1 : 0];
  return { e, st: e.st, long: [1.35, 1, 1.15, 1.7], pose: m => way(m), size(w, h) { way = all[w / h < .9 ? 1 : flat.matches ? 2 : 0]; way(0); e.size(w, h); }, draw(m, T) { e.draw(window.__CAM__ || way(m), T); } };
}
