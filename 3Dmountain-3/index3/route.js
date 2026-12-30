/* 四滴合成一大滴以後的路（2026-12-29，index3）。
   合體以前跟 index-v5-live-card 一模一樣。合體時往右的轉動慢慢收完（p 1.03 以前停好），之後左右完全不動：
   鏡頭只繞著「水滴落海的那一點」往上升、往下看，落點一直在畫面正中央，最後和海面那一段的俯角一樣（垂直往下差 24.2 度）。 */
import { createRoute as before, KEYS, END } from "./route-coast.js";
export { KEYS, END };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, s5 = t => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
/* 每一段在哪裡（p） */
export const PASS = {
  brake: [.970, 1.030],      /* 轉動收完：速度平順降到 0，沒有一頓 */
  nod: [.912, 1.048],        /* 先低頭一點，把落點帶到畫面中間 */
  crane: [.984, 1.206],      /* 往上升、往下看：四滴還在合的時候就開始 */
  lead: .900,                /* 從這裡開始往下：四滴收攏的中心、合成的大滴、落海，是同一條只往下的線 */
  touch: 1.036,              /* 球的下緣碰到水：不加速撞下去，順著同一個速度沒進去 */
  gone: 1.110,               /* 整顆沉到水面下 */
  open: [1.084, 1.216],      /* 水滴自己變成開口：球還剩一點弧頂在水上，光就從那裡透上來，中間沒有空的一格 */
  why: 1.238,                /* 標題停在這裡讀 */
  way: [1.250, 1.80]         /* 沿著路走：慢慢起步、慢慢停 */
};
export const DOWN = -65.8 * Math.PI / 180, FALL = 23, REST = 13;   /* 碰到水、整顆沒入那兩刻往下的速度（半徑／p） */
/* 大水滴在畫面上的半徑（點），跟 drops.js 同一條算式 */
export const bigPx = (W, H) => { const g = clamp(Math.min(H * .0341, W * .0649), Math.min(22, W * .066), 43); return .9 * Math.max(g * 1.9, Math.min(84, H * .072)); };   /* .9：合起來那顆再小一成（2026-12-30）；落水和開口都照這個大小算 */
/* 碰到水以後，球心離水面幾個半徑：先被水輕輕拉進去，再慢慢停。碰到水以前的高度由畫面上那條線決定（LAND.yt、LAND.ys，見 fit），兩邊速度剛好接上 */
const hop = (x0, y0, m0, x1, y1, m1, x) => { const h = x1 - x0, t = (x - x0) / h, s = t * t, c = s * t; return (2 * c - 3 * s + 1) * y0 + (c - 2 * s + t) * h * m0 + (3 * s - 2 * c) * y1 + (c - s) * h * m1; };
export const height = p => p <= PASS.touch ? 1 + FALL * (PASS.touch - p) : p < PASS.gone ? hop(PASS.touch, 1, -FALL, PASS.gone, -1.16, -REST, p) : -1.16 - REST * (p - PASS.gone);
/* 打開多少：一出現就跟水滴一樣大（BORN，見 fit），貼著它的水線慢慢推開，越開越快一點，推出畫面時也不慢下來；小的時候多停留一下，看得到水的邊 */
let BORN = .05; const LIP = [.013, .050];   /* 浪邊多厚（螢幕高）：剛打開、打開以後；sea.js 用同一組 */
export const lipAt = o => mix(LIP[0], LIP[1], ss(0, .4, o));
export const openAt = p => { const t = clamp((p - PASS.open[0]) / (PASS.open[1] - PASS.open[0])), u = 1.32 * t * t / (t + .32); return p <= PASS.open[0] ? 0 : t >= 1 ? 1 : BORN + (1 - BORN) * u; };
/* 剛打開的那一下：水滴和底下的海疊在一起，水滴化成那片海 */
export const veilAt = p => 1 - ss(PASS.open[0], PASS.open[0] + .015, p);
const EASE = .045;
export const wayAt = p => { const [a, b] = PASS.way, L = b - a, t = clamp(p - a, 0, L), D = L - EASE; return t < EASE ? t * t / 2 / EASE / D : t > L - EASE ? 1 - (L - t) ** 2 / 2 / EASE / D : (t - EASE / 2) / D; };
/* 開口的圓在畫面上多大（點）：跟 sea.js 同一條算式，落海的水圈和白沫要跑在它前面 */
export const holePx = (p, W, H) => { const o = openAt(p); return (Math.hypot(W / H * .5, .5) + 8 * lipAt(o)) * o * H; };
/* 反過來：路走到 way 的時候 p 是多少 */
export const pOf = way => { if (way <= 0) return PASS.why; if (way >= 1) return PASS.way[1]; let a = PASS.way[0], b = PASS.way[1]; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; wayAt(m) < way ? a = m : b = m; } return (a + b) / 2; };
export const newsAt = p => clamp((p - 1.84) / .16);

export function createRoute(keys = KEYS, lean, ease, tall = false) {
  const R = before(keys, lean, ease, tall), [a, b] = PASS.brake, L = b - a;
  /* 舊路走到哪裡：a 之後速度從 1 平順降到 0（位置、速度、加速度都連續） */
  const warp = p => { if (p <= a) return p; const t = Math.min(1, (p - a) / L); return a + L * (t - t ** 4 * (t * (t - 3) + 2.5)); };
  /* 收轉動的同時先低頭一點：落點離礁石遠一些，正好在開闊的水面上 */
  const nod = tall ? .075 : .115, base = (p, o) => { R.at(warp(p), o); o.pitch -= nod * s5((p - PASS.nod[0]) / (PASS.nod[1] - PASS.nod[0])); return o; };
  const rest = base(PASS.nod[1], {}), LAND = { x: 0, z: 0, R: 1, L: 1, yt: .4375, ys: 1.2, fx: Math.sin(rest.yaw), fz: -Math.cos(rest.yaw) };
  /* 落點：停好的鏡頭，畫面正中央的那一點水面。球在它的正上方，所以一路往下就是一路往畫面中間走 */
  function fit(W, H, zoom = 1) { const foc = H / 2 / Math.tan(clamp(rest.fov * zoom, 14, 84) * Math.PI / 360), r = bigPx(W, H), d = rest.y / Math.sin(-rest.pitch), c = Math.cos(rest.pitch) * d; BORN = .80 * r / ((Math.hypot(W / H * .5, .5) + 8 * LIP[0]) * H); LAND.L = d; LAND.R = r * d / foc; LAND.x = rest.x + LAND.fx * c; LAND.z = rest.z + LAND.fz * c;
    /* 球在落點上方 c 個半徑的時候，在畫面的多高（0 上緣、1 下緣）：碰到水那一刻的位置和速度，給 drops.js 接上去 */
    const look = (p, c) => { const o = at(p, {}), cp = Math.cos(o.pitch), sp = Math.sin(o.pitch), h = (LAND.x - o.x) * Math.sin(o.yaw) - (LAND.z - o.z) * Math.cos(o.yaw), y = c * LAND.R - o.y; return .5 - (y * cp - h * sp) / (h * cp + y * sp) / 2 / Math.tan(clamp(o.fov * zoom, 14, 84) * Math.PI / 360); }, e = .0015;
    LAND.yt = look(PASS.touch, 1); LAND.ys = (look(PASS.touch + e, height(PASS.touch + e)) - look(PASS.touch - e, height(PASS.touch - e))) / 2 / e; }
  fit(1600, 900);
  return { ...R, LAND, fit, rest, warp, at };
  function at(p, o = {}) {
    p = clamp(p, 0, END); if (p <= PASS.nod[0]) return R.at(p, o);
    base(p, o); const k = s5((p - PASS.crane[0]) / (PASS.crane[1] - PASS.crane[0])), pitch = mix(rest.pitch, DOWN, k);
    if (p > PASS.crane[0]) { const c = LAND.L * Math.cos(pitch); o.x += LAND.x - LAND.fx * c - rest.x; o.z += LAND.z - LAND.fz * c - rest.z; o.y += -LAND.L * Math.sin(pitch) - rest.y; o.pitch += pitch - rest.pitch; o.far = LAND.L; }
    return o; }
}
