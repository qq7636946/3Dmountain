/* 山谷地圖・鏡頭（2026-12-24）
   一個位置只有兩種：全景（null）或四個地方之一。go() 換目標，update() 每一格把數值寫進 framing、景深和光。
   每一段飛行都是「急動最小」的五次曲線，從現在的位置、速度、加速度接過去：飛到一半改目標，畫面也不會頓、不會跳。
   看的點先到，距離和角度慢一點點才停，落點才會輕。兩個地方之間會先退開一點、往湖心靠一點，再落下去。 */
import { HOME_VIEW, OPEN_VIEW, SITES } from './data.js';

const T = {
  open: 5.2, in: 1.9, out: 1.75, hopBase: 1.6, hopPer: .07,          /* 秒 */
  lag: { azimuth: 1.12, tilt: 1.06, logD: 1, fov: 1, tx: .9, tz: .9, ty: .9, roll: 1.1, shiftX: 1, shiftY: 1, blur: 1, band: 1, soft: 1, sides: 1, focusY: 1, dim: 1.05, dimR: 1 },
  back: .055, backMax: .34, backMin: .1,                                /* 兩地之間退開多少（距離的對數，照兩地距離）*/
  bow: .3,                                                               /* 往湖心靠多少 */
  drag: { az: 22, tiltUp: 9, tiltDown: 14, gain: .11, ease: 7 }
};
const LOOK = {
  home: { blur: .62, band: .25, soft: .36, sides: .30, focusY: .5, dim: .42, dimR: .36 },
  open: { blur: .5, band: .2, soft: .44, sides: .3, focusY: .46, dim: .3, dimR: .4 },
  site: { blur: .82, band: .13, soft: .46, sides: .62, focusY: .5, dim: .42, dimR: .34 }
};
const KEYS = ['azimuth', 'tilt', 'logD', 'fov', 'tx', 'ty', 'tz', 'roll', 'shiftX', 'shiftY', 'blur', 'band', 'soft', 'sides', 'focusY', 'dim', 'dimR'];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function createFlight({ stage, reducedMotion = false } = {}) {
  const { framing, tilt, light, atlas } = stage, anchors = atlas.anchors, lake = atlas.lake.center;
  const portrait = () => innerWidth < innerHeight * .85;

  /* 每個位置的數值：直的螢幕另外擺 */
  function pose(id) {
    const aspect = innerWidth / Math.max(1, innerHeight), up = portrait();
    if (id === 'open') { const v = OPEN_VIEW; return { ...v, logD: Math.log(v.distance), ...LOOK.open }; }
    const s = SITES.find(x => x.id === id);
    if (!s) { const v = HOME_VIEW;                                     /* 直的螢幕：轉到四個地方兩兩分在上下左右，距離照寬度算 */
      return up ? { ...v, azimuth: 264, tilt: 48, tx: .35, tz: 0, roll: 0, shiftX: 0, shiftY: -.05, fov: 30, logD: Math.log(24.5 * Math.pow(.462 / aspect, .95 - .42 * clamp((aspect - .5) / .2, 0, 1))), ...LOOK.home, blur: .12 }
        : { ...v, logD: Math.log(v.distance * Math.pow(Math.max(1, 1.5 / aspect), .85)), ...LOOK.home }; }
    const a = anchors[s.i], v = s.view;
    return { azimuth: v.azimuth, tilt: v.tilt, fov: v.fov, tx: a.x + (v.dx || 0), ty: .105 + (v.dy || 0), tz: a.z + (v.dz || 0), roll: 0, shiftX: 0, shiftY: up ? -.21 : 0,
      logD: Math.log(v.distance * (up ? 1.38 * Math.pow(.462 / aspect, .5) : Math.pow(Math.max(1, 1.5 / aspect), .5))), ...LOOK.site, focusY: up ? .71 : .5 };
  }

  const p = {}, v = {}, a = {}, seg = { on: false, t: 0, T: 1, c: {}, hop: 0, bow: [0, 0] };
  let at = 'open', from = null, k = 0;                                 /* k：0 全景 → 1 停在某個地方 */
  { const q = pose('open'); for (const key of KEYS) { p[key] = q[key]; v[key] = 0; a[key] = 0; } }

  const drag = { az: 0, tilt: 0, taz: 0, ttilt: 0, on: false };

  function plan(to, seconds, { hop = 0, bow = [0, 0] } = {}) {
    p.azimuth += drag.az; p.tilt += drag.tilt; drag.az = drag.tilt = drag.taz = drag.ttilt = 0;       /* 使用者轉過的角度併進來 */
    const q = pose(to); q.azimuth += Math.round((p.azimuth - q.azimuth) / 360) * 360;
    seg.on = true; seg.t = 0; seg.T = seconds; seg.hop = hop; seg.bow = bow; seg.c = {};
    for (const key of KEYS) { const D = seconds * (T.lag[key] || 1), d = q[key] - p[key], V = v[key], A = a[key];
      seg.c[key] = [p[key], V, A / 2, (20 * d - 12 * V * D - 3 * A * D * D) / (2 * D ** 3), (-30 * d + 16 * V * D + 3 * A * D * D) / (2 * D ** 4), (12 * d - 6 * V * D - A * D * D) / (2 * D ** 5), D, q[key]]; }
  }
  const bump = (s, T0) => { if (s <= 0 || s >= 1) return [0, 0, 0]; const u = s * (1 - s), du = (1 - 2 * s) / T0, ddu = -2 / (T0 * T0); return [64 * u ** 3, 192 * u * u * du, 64 * (6 * u * du * du + 3 * u * u * ddu)]; };

  function go(id, { cut = false, again = false, seconds } = {}) {
    const to = id || 'home'; if (to === at && !cut && !again) return 0; if (to !== at) from = at; at = to;
    if (cut || reducedMotion) { const q = pose(to); for (const key of KEYS) { p[key] = q[key]; v[key] = 0; a[key] = 0; } seg.on = false; k = to === 'home' || to === 'open' ? 0 : 1; drag.az = drag.tilt = drag.taz = drag.ttilt = 0; return 0; }
    let S = seconds, hop = 0, bow = [0, 0];
    if (from === 'open') S ??= T.open; else if (to === 'home') S ??= T.out; else if (from === 'home') S ??= T.in;
    else { const q = pose(to), dx = q.tx - p.tx, dz = q.tz - p.tz, far = Math.hypot(dx, dz); S ??= T.hopBase + T.hopPer * far; hop = clamp(T.back * far, T.backMin, T.backMax);
      const mx = (q.tx + p.tx) / 2, mz = (q.tz + p.tz) / 2; bow = [(lake.x - mx) * T.bow, (lake.z - mz) * T.bow]; }
    plan(to, S, { hop, bow }); return S;
  }

  function step(dt) {
    if (seg.on) {
      seg.t += dt; let live = false;
      for (const key of KEYS) { const c = seg.c[key], D = c[6], t = Math.min(seg.t, D); if (seg.t < D) live = true;
        if (seg.t >= D) { p[key] = c[7]; v[key] = 0; a[key] = 0; }
        else { p[key] = c[0] + t * (c[1] + t * (c[2] + t * (c[3] + t * (c[4] + t * c[5])))); v[key] = c[1] + t * (2 * c[2] + t * (3 * c[3] + t * (4 * c[4] + t * 5 * c[5]))); a[key] = 2 * c[2] + t * (6 * c[3] + t * (12 * c[4] + t * 20 * c[5])); } }
      if (seg.hop || seg.bow[0] || seg.bow[1]) { const s = seg.t / seg.T, [b, b1, b2] = bump(s, seg.T);
        p.logD += seg.hop * b; v.logD += seg.hop * b1; a.logD += seg.hop * b2; p.tx += seg.bow[0] * b; v.tx += seg.bow[0] * b1; a.tx += seg.bow[0] * b2; p.tz += seg.bow[1] * b; v.tz += seg.bow[1] * b1; a.tz += seg.bow[1] * b2; }
      if (!live) seg.on = false;
    }
    const e = 1 - Math.exp(-dt * T.drag.ease); drag.az += (drag.taz - drag.az) * e; drag.tilt += (drag.ttilt - drag.tilt) * e;
    if (Math.abs(drag.taz - drag.az) < 2e-3) drag.az = drag.taz; if (Math.abs(drag.ttilt - drag.tilt) < 2e-3) drag.tilt = drag.ttilt;
    k = clamp((p.blur - LOOK.home.blur) / (LOOK.site.blur - LOOK.home.blur), 0, 1);
  }
  function write() {
    const az = p.azimuth + drag.az;
    Object.assign(framing, { azimuth: az, entryAzimuth: az, tilt: clamp(p.tilt + drag.tilt, 24, 84), distance: Math.exp(p.logD), fov: p.fov, tx: p.tx, ty: p.ty, tz: p.tz, roll: p.roll, shiftX: p.shiftX, shiftY: p.shiftY, moveX: 0, moveY: 0, swayX: 0, swayY: 0, entryTilt: 0, entryDist: 0 });
    Object.assign(tilt, { amount: p.blur, band: p.band, soft: p.soft, sides: p.sides, focusY: p.focusY, focusX: .5 });
    Object.assign(light, { dim: p.dim, r: p.dimR, x: .5, y: p.focusY });
  }
  write();
  return {
    T, LOOK, state: { get at() { return at; }, get from() { return from; }, get moving() { return seg.on || drag.az !== drag.taz || drag.tilt !== drag.ttilt; }, get progress() { return seg.on ? Math.min(1, seg.t / seg.T) : 1; }, get k() { return k; }, get p() { return p; } },
    go, update(dt) { step(Math.min(dt, .05)); write(); },
    refit() { if (!seg.on) { const q = pose(at); for (const key of KEYS) { p[key] = q[key]; v[key] = a[key] = 0; } } else go(at === 'home' ? null : at, { cut: true }); write(); },
    dragBy(dx, dy) { const g = T.drag; drag.taz = clamp(drag.taz - dx * g.gain, -g.az, g.az); drag.ttilt = clamp(drag.ttilt - dy * g.gain * .7, -g.tiltDown, g.tiltUp); },
    pose
  };
}
