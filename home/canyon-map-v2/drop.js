/* 水滴（2026-12-25）：破水時跟著浮上來，在山道裡帶路，最後落進河裡，光順著四條河流到海。
   位置全部由「路程」決定：載入時沿著河的中線先排好一條路（避開岩壁、草、標題，留在看得到的地方），之後每一格只查表，往回捲就原路退回。
   樣子在 post.js（一顆透鏡，只在它那一小圈裡算）；倒影、漣漪、水裡的光在 water.js。只有很小的浮動用到時間。 */
import * as THREE from "three";
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, near = (dt, k) => 1 - Math.exp(-dt * k);
/* R 半徑；HI 出水時的高度、LOW 帶路時的高度；SINK 開始往下、碰到水、整顆化進水裡；RING 漣漪推多久；RUN 光開始跑、到海；LEAD 帶在前面多遠（最近、最喜歡、最遠）；MIRROR 倒影、STREAK 水面那道光 */
export const DROP = { R: .40, HI: 2.2, LOW: 1.28, SINK: [.338, .374, .385], RING: .042, RUN: [.377, .535], LEAD: [6.5, 10, 13.5], MIRROR: .9, STREAK: .20 };

export function createDrop({ land, post, tier }) {
  const less = matchMedia("(prefers-reduced-motion: reduce)").matches, low = tier === "low", rivers = land.info.rivers, w = land.water.u, f = post.fin.u, AIR = 2.47;
  for (const [a, b] of [["uSunD", "uSunDir"], ["uSunC", "uSunCool"], ["uSkU", "uSkyUp"], ["uSkL", "uSkyLow"]]) f[a].value = land.U[b].value;   /* 和天空、陽光同一份 */

  /* 河的中線：磨平小彎，用平滑曲線取點 */
  const B = rivers.B, n = B.length, C = [0, 1].map(k => { let a = Float64Array.from(B, p => p[k]); for (let r = 0; r < 10; r++) a = a.map((v, i) => i && i < n - 1 ? (a[i - 1] + 2 * v + a[i + 1]) / 4 : v); return a; });
  const cr = (a, s) => { const m = a.length - 1; s = clamp(s, 0, m); const i = Math.min(m - 1, s | 0), t = s - i, p1 = a[i], p2 = a[i + 1], p0 = a[Math.max(0, i - 1)], p3 = a[Math.min(m, i + 2)]; return p1 + .5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0))); };
  const nearest = (x, z, from) => { let b = from, d = 1e9; for (let s = Math.max(0, from - 4); s < Math.min(n - 1, from + 14); s += .25) { const e = Math.hypot(cr(C[0], s) - x, cr(C[1], s) - z); if (e < d) { d = e; b = s; } } return b; };

  const size = a => DROP.R * (a < 1.2 ? mix(1.3, 1, clamp((a - .45) / .75)) : 1);   /* 直的手機鏡頭比較廣，水滴放大一點才看得清楚 */
  /* 排路：每一小段試幾個「多前面、多偏」，看得到、不擋、不撞的分數最好，再整條磨順 */
  const N = 176, END = DROP.SINK[2], paths = new Map(), height = p => mix(DROP.HI, DROP.LOW, ss(.012, .10, p)) + .10 * Math.sin(p * 46) * ss(.08, .13, p) * (1 - ss(.312, .338, p));
  function* plan(road, aspect) {
    const LS = 15, SS = [-.9, -.45, 0, .45, .9], M = LS * SS.length, R = size(aspect), cost = new Float64Array(M).fill(0), next = new Float64Array(M), back = [], S0 = [], o = {}, narrow = aspect < 1.2 ? mix(1.55, 1, clamp((aspect - .45) / .75)) : 1; let s0 = 0, first = 1e9;
    for (let s = 0; s < n - 1; s += .5) { road.at(0, o); const e = Math.hypot(C[0][s | 0] - o.x, C[1][s | 0] - o.z); if (e < first) { first = e; s0 = s; } }
    const spot = (s, side) => { const x = cr(C[0], s), z = cr(C[1], s), dx = cr(C[0], s + 1) - cr(C[0], s - 1), dz = cr(C[1], s + 1) - cr(C[1], s - 1), l = Math.hypot(dx, dz) || 1; return [x - dz / l * side, z + dx / l * side]; };
    for (let i = 0; i <= N; i++) { const p = i / N * END; road.at(p, o); s0 = i ? nearest(o.x, o.z, s0) : s0; S0.push(s0); const y = height(p), cy = Math.cos(o.yaw), sy = Math.sin(o.yaw), tv = Math.tan(Math.min(84, o.fov * narrow) * Math.PI / 360), ce = Math.cos(o.pitch), se = Math.sin(o.pitch), from = new Int16Array(M);
      for (let k = 0; k < M; k++) { const L = mix(DROP.LEAD[0], DROP.LEAD[2], (k % LS) / (LS - 1)), sd = SS[k / LS | 0], [x, z] = spot(s0 + L, sd), X = x - o.x, Y = y - o.y, Z = z - o.z, fw = X * sy - Z * cy, vz = Math.max(.5, fw * ce + Y * se), sx = (X * cy + Z * sy) / (vz * tv * aspect), v = .5 - (Y * ce - fw * se) / (vz * tv) * .5;
        let q = ((L - DROP.LEAD[1]) / 3.4) ** 2 * .10 + sd * sd * .16 + ss(.30, .85, Math.abs(sx)) * 3 + ss(.60, .72, v) * 6, block = 0; const d = Math.hypot(X, Y, Z);
        for (let j = 2; j < 15; j++) { const t = j / 14, a = o.x + X * t, b = o.z + Z * t, h = land.heightAt(a, b), top = h > .03 ? h + (h < 1.6 ? .62 : .25) : 0; block = Math.max(block, ss(-.10, .55, top - (o.y + Y * t - R * t))); } q += block * 5;
        let best = 1e9, bi = k; if (i) for (let m = 0; m < M; m++) { const dl = (m % LS - k % LS) * (DROP.LEAD[2] - DROP.LEAD[0]) / (LS - 1), ds = SS[m / LS | 0] - sd; if (Math.abs(dl) > 1.01 || Math.abs(ds) > .5) continue; const c = cost[m] + dl * dl * .5 + ds * ds * .9; if (c < best) { best = c; bi = m; } } else best = 0; next[k] = best + q; from[k] = bi; }
      cost.set(next); back.push(from); yield; }
    let k = 0; for (let m = 1; m < M; m++) if (cost[m] < cost[k]) k = m; const S = new Float64Array(N + 1), E = new Float64Array(N + 1); for (let i = N; i >= 0; i--) { S[i] = S0[i] + mix(DROP.LEAD[0], DROP.LEAD[2], (k % LS) / (LS - 1)); E[i] = SS[k / LS | 0]; k = back[i][k]; }
    const soft = (a, r) => { for (let q = 0; q < r; q++) { const c = a.slice(); for (let i = 1; i < N; i++) a[i] = (c[i - 1] + 2 * c[i] + c[i + 1]) / 4; } return a; }; soft(S, 40); soft(E, 70); const X = new Float64Array(N + 1), Z = X.slice(); for (let i = 0; i <= N; i++) [X[i], Z[i]] = spot(S[i], E[i]); soft(X, 6); soft(Z, 6);
    road.at(0, o); return { X, Z, S, S0, base: { ...o } }; }
  const slot = (road, aspect) => { let m = paths.get(road); if (!m) paths.set(road, m = {}); return [m, road.K[0].fov + "/" + road.K.length + "/" + (aspect < 1 ? "t" : "w") + Math.round(Math.min(aspect, 1.8) * 4)]; };
  const planOf = (road, aspect) => { const [m, key] = slot(road, aspect); if (!m[key]) { const g = plan(road, aspect); let r; do r = g.next(); while (!r.done); m[key] = r.value; } return m[key]; };
  /* 開頁時先算好，一格最多 5 毫秒 */
  async function prepare(road, aspect, wait) { const [m, key] = slot(road, aspect); if (m[key]) return; const g = plan(road, aspect); for (let t = performance.now(); ;) { const r = g.next(); if (r.done) { m[key] = r.value; return; } if (performance.now() - t > 5) { await wait(); t = performance.now(); } } }
  const at = (P, p, out) => { const s = clamp(p / END) * N; return out.set(cr(P.X, s), height(p), cr(P.Z, s)); };

  /* 四條河的光：每條河從「和落水處差不多同一個緯度」開始，一起走到海 */
  const EXT = 28, runs = P => P.run ||= "ABCD".split("").map(c => { const R = rivers[c], m = R.length + EXT - 1, z0 = P.Z[N] + 2; let i = 0; if (c === "B") i = P.S[N]; else for (let j = 0; j < R.length; j++) if (R[j][1] > z0) i = j; if (c !== "B") i = Math.max(i, R.length * .30); return [i / m, (R.length + 7) / m]; });

  const D = new THREE.Vector3(), T = new THREE.Vector3(), A = new THREE.Vector3(1, 1, 1), here = { road: null, aspect: 1.78, wide: 1 }, S = { speed: 0, k: 0, x: 0, z: 0, t: 0, fx: .5, fy: .42, on: false, p: 0, a: 0, stay: 0, off: 0, free: 1, fade: 0, from: 0 };
  const quiet = () => { if (S.on) { S.on = false; w.uDropA.value.set(0, 0, 0, 0); w.uRing.value.w = 0; w.uRunA.value.set(0, 0, 0); f.uDa.value.x = 0; } };

  const api = { DROP, S, D, planOf, prepare,
    /* 水下那一顆泡泡要接到哪裡：回傳半徑（首頁公尺），位置寫進 out（水下場景的座標：鏡頭在 x 0、z 0，水面 y 0，往前是 -z） */
    inWater(out, under, cam) { if (!here.road) return 0; const P = planOf(here.road, here.aspect), b = P.base, k = b.y / AIR, R = size(here.aspect) / k; at(P, 0, T); const X = T.x - b.x, Z = T.z - b.z, c = Math.cos(b.yaw), s = Math.sin(b.yaw); out.set((X * c + Z * s) / k, T.y / k, -(X * s - Z * c) / k);
      /* 手機的河谷鏡頭比水下的廣：照兩邊視角的比例把那一顆往畫面中心收、縮小，看起來才是同一顆 */
      const tan = f => Math.tan(f * Math.PI / 360), r = tan(b.fov) / tan(clamp(b.fov * here.wide, 14, 84)); if (Math.abs(r - 1) < .004) return R; const e = Math.max(-.95, under?.S.y ?? 0), go = 1.5 * ss(-.46, 4.4, -e), a = b.pitch + (.32 - b.pitch) * ss(-.36, .9, -e), ca = Math.cos(a), sa = Math.sin(a), y = out.y - e, z = out.z + go, f = y * sa - z * ca, u = (y * ca + z * sa) * r; return out.set(out.x * r, e + f * sa + u * ca, -f * ca + u * sa - go), R * r; },

    update({ dt, time, cam, now, p: at0, q, road, under, wet, W, HH, explore }) {
      const p0 = q ?? at0, cut = Math.abs(time - S.t - dt) > .004; S.t = time; here.road = road; here.aspect = W / HH; here.wide = cam.fov / now.fov; rush(dt, cut, now, cam, p0, wet, explore);
      /* 鏡頭離開路上（自由探索、從空中跳過去）就沒有它：在原地很快淡掉，到了新的地方再慢慢出現，不會突然不見 */
      road.at(p0, here); const off = wet ? 0 : Math.hypot(now.x - here.x, now.y - here.y, now.z - here.z); S.free = explore ? cut || S.free < .02 ? 0 : S.free * Math.exp(-dt * 8) : cut ? 1 : S.free + (1 - S.free) * near(dt, 8);
      let p = p0, stay = S.free * (1 - ss(.35, 3, off)); if (cut) S.fade = 0; else if (off > .5 && S.off <= .5 && S.on && S.stay > .05) { S.from = S.p; S.fade = S.stay; } S.off = off; if (S.fade > 0) { S.fade *= Math.exp(-dt * 8); if (S.fade > Math.max(.02, stay)) { p = S.from; stay = S.fade; } else S.fade = 0; }
      if (p > .56) return quiet(); const P = planOf(road, here.aspect), h = wet ? under.S.y : AIR, live = less ? 0 : wet ? ss(1.4, AIR, h) : 1; S.on = true; S.p = p; S.stay = stay;
      const R = size(here.aspect), [a0, a1, a2] = DROP.SINK, sink = clamp((p - a0) / (a1 - a0)), melt = clamp((p - a1) / (a2 - a1)), calm = live * (1 - ss(0, .35, sink)); at(P, p, D); D.y = p < a1 ? mix(D.y, R, sink * sink * (1.6 - .6 * sink)) : R * (1 - 2.05 * melt * (.55 + .45 * melt)); D.y += .045 * Math.sin(time * 1.05) * calm;
      const wob = .030 * live * (1 - .6 * sink), fall = Math.sin(Math.PI * sink) * .06, flat = ss(0, 1, melt); A.set(1 + wob * Math.sin(time * 1.9) - fall * .5 + flat * .26, (1 + wob * Math.sin(time * 1.9 + 2.1) + fall) * (1 - .42 * flat), 1 + wob * Math.sin(time * 1.37 + 4) - fall * .5 + flat * .26);
      S.a = stay * (p >= a2 ? 0 : 1) * (wet ? ss(-.60, -.45, h) : 1);
      /* 眼睛還在水面下時，河谷的鏡頭停在水面上一點：把水滴往上補一點，才會和水下那一顆疊在同一個地方 */
      T.copy(D); if (wet) T.y += Math.max(0, now.y - h * under.k); const seen = post.drop(cam, T, R, A, S.a);
      /* 水裡：倒影、一道光、停著時很淡的圈；破水和落水各有一圈推出去的漣漪 */
      const g = w.uDropA.value, hi = Math.max(0, D.y); w.uDrop.value.set(D.x, D.y, D.z, R); const vis = S.a * (seen ? 1 : 0) * (wet ? ss(.1, .8, h) : 1) * ss(-.3, .2, D.y);
      const tr = clamp((p - a1) / DROP.RING), up = wet ? clamp((h + .1) / 2.4) : 1; g.set(low ? 0 : DROP.MIRROR * vis, DROP.STREAK * vis, vis * (1 - ss(.7, 2.4, hi)) * live, 0);
      if (tr > 0 && tr < 1) { g.w = stay * .75 * ss(.02, .20, tr) * (1 - ss(.22, .60, tr)); w.uRing.value.set(P.X[N], P.Z[N], .25 + 4.6 * (1 - (1 - tr) ** 1.6), stay * ss(0, .08, tr) * (1 - tr) ** 1.3); } else if (up > 0 && up < 1) { w.uRing.value.set(D.x, D.z, .2 + 4 * up, .5 * ss(0, .1, up) * (1 - up) ** 1.4); } else w.uRing.value.w = 0;
      /* 光往下游跑：先只有這一條，四條河都看得到的時候一起流到海，在地圖完全出現以前淡掉 */
      const e = clamp((p - DROP.RUN[0]) / (DROP.RUN[1] - DROP.RUN[0])), go = e * (.75 + .25 * e), end = 1 - ss(.505, .545, p); if (e > 0 && end > 0 && stay > 0) { const way = runs(P), u = w.uRun.value; for (let i = 0; i < 4; i++) u["xyzw"[i]] = mix(way[i][0], way[i][1], go); w.uRunA.value.set(stay * end * ss(0, .05, e), stay * end * ss(.415, .455, p), way[1][0]); } else w.uRunA.value.set(0, 0, 0); } };
  if (window.__CM__) window.__CM__.drop = api; return api;

  /* 飛多快：只看鏡頭真的移動了多少；貼著河面才有，慢慢進來、慢慢退掉。時間不連續＝直接換到別的地方，不算在飛 */
  function rush(dt, cut, now, cam, p, wet, explore) { const dx = now.x - S.x, dz = now.z - S.z, v = Math.hypot(dx, dz) / Math.max(dt, .004); S.x = now.x; S.z = now.z; if (low || less) return; if (cut) { S.speed = S.k = 0; return post.rush(0); } const hold = wet || explore || p > .40 || v > 90 ? 0 : 1 - ss(2.2, 5, now.y); S.speed += ((v > 90 ? 0 : v) - S.speed) * near(dt, 9); S.k += (hold * ss(.6, 3, S.speed) * S.speed / (S.speed + 9) - S.k) * near(dt, 6); if (S.k < .004) { S.k = 0; return post.rush(0); }
    if (v > .5) { const c = Math.cos(now.yaw), s = Math.sin(now.yaw), l = Math.hypot(dx, dz), sg = dx * s - dz * c < 0 ? -1 : 1, X = (dx * c + dz * s) / l * sg, F = Math.max(.6, (dx * s - dz * c) / l * sg), e = cam.projectionMatrix.elements, k = near(dt, 5); S.fx += (clamp(.5 + X / F * e[0] * .5 * .6, .28, .72) - S.fx) * k; S.fy += (clamp(.5 - Math.tan(now.pitch) * e[5] * .5, .3, .5) - S.fy) * k; } post.rush(S.k, S.fx, S.fy); }
}
