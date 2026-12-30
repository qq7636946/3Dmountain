/* index3 的鏡頭（2026-12-29），跟 index-v5-live-card/road.js 一樣，路線換成 route.js：合體後左右不動、只往上升往下看。
   鏡頭怎麼走：沿路滑（glide）、跳到某一站（沿路飛、從空中飛）、直式畫面看寬一點、自由探索 */
import { createRoute, KEYS, END, PASS } from "./route.js";
import { ground } from "../index-v4/core/heights.js";
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, near = (dt, k) => 1 - Math.exp(-dt * k);
const FIELDS = ["x", "y", "z", "yaw", "pitch", "far", "fov", "side", "blur", "day", "px", "pz", "pr"], MOVE = ["x", "y", "z", "yaw", "pitch"];
export const pose = () => Object.fromEntries(FIELDS.map(k => [k, 0]));
const blend = (a, b, t, o) => { for (const k of FIELDS) o[k] = mix(a[k], b[k], t); o.yaw = a.yaw + ((b.yaw - a.yaw + Math.PI * 3) % (Math.PI * 2) - Math.PI) * t; return o; };
const soft = k => k * k * k * (k * (k * 6 - 15) + 10), hump = e => 1 - (2 * e - 1) ** 4, GLIDE = 2.6;

export function createRoad({ still = false, tall: forced = false } = {}) {
  const wide = createRoute(KEYS), tall = createRoute(KEYS.map(k => ({ ...k, ...k.tall })), [.55, .08], undefined, true), R = { p: 0, target: 0, v: 0, fly: null, now: pose(), road: wide, explore: false };
  const want = pose(), from = pose(), tmp = pose(), PA = pose(), PB = pose(), run = { q: 0, x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }, was = { q: 0, x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };
  const at = (p, o) => R.road.at(clamp(p, 0, END), o);
  R.resize = (w, h) => { R.road = forced || w < h ? tall : wide; R.road.fit(w, h, R.lens(w / h)); }; R.at = at;

  /* 往前滑：速度自己也慢慢變，起步和停下都沒有一頓。open：從水下升上來的最後三成才開始滑 */
  function glide(dt, open) { if (R.p === R.target) { R.v = 0; return; } R.v += ((R.target - R.p) * GLIDE * open - R.v) * near(dt, 13); R.p = clamp(R.p + R.v * dt, 0, END); if (Math.abs(R.target - R.p) < 2e-5 && Math.abs(R.v) < 4e-4) { R.p = R.target; R.v = 0; } }

  /* 沿路飛：快慢照「畫面動了多少」分配，按下去馬上動，中間不會突然衝，到站慢慢停 */
  function table(a, b) { const n = 96, s = new Float32Array(n + 1); at(a, PA); for (let i = 1; i <= n; i++) { at(mix(a, b, i / n), PB); s[i] = s[i - 1] + Math.hypot(PB.x - PA.x, PB.y - PA.y, PB.z - PA.z) / Math.max(2, PA.far) + Math.abs(PB.yaw - PA.yaw) + Math.abs(PB.pitch - PA.pitch) + (mix(a, b, (i - .5) / n) > 1.02 ? Math.abs(b - a) / n * 9 : 0) + 1e-5; Object.assign(PA, PB); } return s; }
  const there = e => { const s = R.fly.way, n = s.length - 1, w = e * s[n]; let i = 0; while (i < n - 1 && s[i + 1] < w) i++; return mix(R.fly.a, R.fly.b, (i + (w - s[i]) / (s[i + 1] - s[i])) / n) + (R.p - R.fly.b) * e; };
  const coast = () => { const s = R.fly.t * R.fly.ms / 1000; return s * Math.exp(-6 * s) * (1 - R.fly.t); };   /* 起飛時把原本的速度慢慢收掉 */
  const along = () => { if (R.fly?.a == null) return R.p; const k = R.fly.t; return clamp(there(k * k * (3 - 2 * k)) + R.fly.v * coast(), 0, END); };
  /* 從空中飛：弧線高過底下的山 */
  function arc(a, b) { const d = Math.hypot(b.x - a.x, b.z - a.z); let hop = d * .10; for (let i = 1; i < 32; i++) { const e = i / 32, x = mix(a.x, b.x, e), z = mix(a.z, b.z, e); let g = 0; for (let k = 0; k < 9; k++) g = Math.max(g, ground(x + (k % 3 - 1) * 3, z + ((k / 3 | 0) - 1) * 3)); hop = Math.max(hop, (g + 4 - mix(a.y, b.y, e)) / hump(e)); } return { t: 0, ms: 1250 + Math.min(1500, d * 13), hop }; }
  R.goTo = (p, cut = false) => { p = clamp(p, 0, END); const a = R.fly ? R.fly.a != null ? along() : -9 : R.p, d = Math.abs(p - a), free = R.explore, v = run.q, w = { ...run }; if (free) { R.explore = false; } R.p = R.target = p; R.v = 0; R.fly = null; if (still || cut) return;
    const lo = Math.min(p, a), hi = Math.max(p, a), sweep = lo >= .5 && hi <= 1.4 || lo >= 1.02;   /* 四條河 → 大海 → 海岸：不管多遠都沿著鏡頭的路飛 */ if (!free && a >= 0 && (sweep || d < (Math.max(p, a) < .375 ? .21 : .19))) { R.fly = { t: 0, ms: sweep ? 1200 + 5200 * (Math.min(hi, PASS.way[0]) - Math.min(lo, PASS.way[0])) + 3000 * (Math.max(hi, PASS.way[0]) - Math.max(lo, PASS.way[0])) : 1100 + 13000 * Math.min(d, .16), a, b: p, v, way: table(a, p) }; return; } Object.assign(from, R.now); R.fly = arc(from, at(p, tmp)); R.fly.w = w; };
  R.set = p => { R.explore = false; R.p = R.target = clamp(p, 0, END); R.v = 0; R.fly = null; };

  /* 自由探索：拖曳旋轉、滾輪縮放、右鍵移動；範圍停在有地形的地方 */
  const orb = R.orb = { az: 0, pol: .8, d: 90, x: 0, z: 0, to: { az: 0, pol: .8, d: 90, x: 0, z: 0 } };
  R.setExplore = v => { if (v === R.explore) return; R.explore = v; Object.assign(from, R.now); if (v) { orb.low = undefined; const n = R.now, pol = Math.max(.12, -n.pitch), d = clamp(n.y / Math.sin(pol), 60, 112), r = Math.cos(pol) * d; orb.az = orb.to.az = -n.yaw; orb.pol = pol; orb.d = d; orb.x = n.x + Math.sin(n.yaw) * r; orb.z = n.z - Math.cos(n.yaw) * r; Object.assign(orb.to, { pol, d, x: orb.x, z: orb.z }); } R.fly = { t: 0, ms: still ? 1 : 1100, hop: 0 }; };
  R.drag = (dx, dy, pan) => { const t = orb.to; if (pan) { const s = orb.d * .0011, c = Math.cos(orb.az), n = Math.sin(orb.az); t.x += (-dx * c - dy * n) * s; t.z += (dx * n - dy * c) * s; } else { t.az -= dx * .0042; t.pol += dy * .0034; } }; R.zoom = k => { orb.to.d *= k; };
  /* 地形只做到南邊 z 128：畫面四周打在地上的點，最南的那一點離看的中心多遠 */
  const RAYS = [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, .55], [1, .55], [0, 1]];
  function south(az, pol, d, fov, aspect) { const c = Math.cos(pol), s = Math.sin(pol), n = Math.tan(fov * Math.PI / 360), y = s * d; let m = Math.cos(az) * c * d; for (const [i, k] of RAYS) { const dy = -s + k * n * c, t = dy < -.1 ? y / -dy : 0; if (t) m = Math.max(m, (c * d - (c + k * n * s) * t) * Math.cos(az) - i * n * aspect * t * Math.sin(az)); } return m; }
  function orbit(dt, o, aspect) { const t = orb.to, k = near(dt, 7); t.d = clamp(t.d, 60, 112); t.az = clamp(t.az, -.6, .6); t.pol = clamp(t.pol, .62, 1.3); t.x = clamp(t.x, -62, 62); t.z = clamp(t.z, -52, Math.min(40, 118 - south(t.az, t.pol, t.d, 36, aspect)));   /* 只在地形有細節的範圍裡轉：左右各 34 度、不貼近、不看背面 */ for (const n of ["az", "pol", "d", "x", "z"]) orb[n] += (t[n] - orb[n]) * k;
    const r = Math.cos(orb.pol) * orb.d; o.x = orb.x + Math.sin(orb.az) * r; o.z = orb.z + Math.cos(orb.az) * r; const g = ground(o.x, o.z) + 18; orb.low = orb.low === undefined ? g : orb.low + (g - orb.low) * near(dt, g > orb.low ? 5 : 1.5); { const a = Math.sin(orb.pol) * orb.d, b = Math.max(orb.low, g - 6), m = clamp(.5 + (a - b) / 12); o.y = mix(b, a, m) + 6 * m * (1 - m); }   /* 至少離地 18：再近岩石就糊了；跟著山慢慢升降，不會一跳一跳 */ o.yaw = -orb.az; o.pitch = -Math.atan2(o.y, r); o.far = Math.hypot(o.y, r); o.fov = 36; o.day = 1; o.blur = 1; o.side = 0; o.px = orb.x; o.pz = orb.z; o.pr = 34; return o; }
  R.busy = () => R.fly || R.p !== R.target || R.explore && Math.abs(orb.to.az - orb.az) + Math.abs(orb.to.pol - orb.pol) + (Math.abs(orb.to.d - orb.d) + Math.abs(orb.to.x - orb.x) + Math.abs(orb.to.z - orb.z)) * .02 > .002;

  /* 每一格：回傳現在的鏡頭 */
  R.step = (dt, open, aspect) => {
    glide(dt, open); if (R.fly) R.fly.t = Math.min(1, R.fly.t + dt * 1000 / R.fly.ms); const q = along(), n = R.now; if (R.explore) orbit(dt, want, aspect); else at(q, want);
    if (R.fly && R.fly.a == null) { const e = soft(R.fly.t); blend(from, want, e, n); n.y += R.fly.hop * hump(e); if (R.fly.w) { const c = coast(); for (const k of MOVE) n[k] += R.fly.w[k] * c; } } else Object.assign(n, want);
    if (dt > 0) { for (const k of MOVE) { run[k] = Math.abs(n[k] - was[k]) < 6 ? (n[k] - was[k]) / dt : 0; was[k] = n[k]; } run.q = Math.abs(q - was.q) < .04 ? (q - was.q) / dt : 0; was.q = q; } if (R.fly && R.fly.t >= 1) R.fly = null; R.q = q; return n; };
  /* 直的畫面看寬一點。只跟畫面比例有關，不跟捲動有關：以前平板在四條河那一站會先拉遠再推近，現在一路到底 */
  R.lens = a => a < 1.2 ? mix(1.55, 1, clamp((a - .45) / .75)) : 1;
  return R;
}
export { END, ground };
