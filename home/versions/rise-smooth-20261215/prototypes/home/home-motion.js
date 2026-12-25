/* HOME 12-22 · motion layer (html[data-home12], ?home12=0 = off, ?h12Motion=0 = this file off)
   One place for the pace of the page: curves, durations, overlaps. The scene modules read window.__H12M__ lazily, every time they
   start a move, so an absent object (switch off, reduced motion, older page) leaves each of them exactly as it was.
   Sub-switches: ?h12rise=0  water -> canyon, ?h12lift=0  canyon -> view from above, ?h12dive=0  view -> sea,
   ?h12road=0  texts of the WHY road, ?h12news=0  PARTNERSHIP -> news -> globe -> 05, ?h12scroll=0  page scroll follow. */
(() => {
  "use strict";
  const html = document.documentElement,
    q = new URLSearchParams(location.search);
  if (!html.hasAttribute("data-home12") || q.get("home12") === "0" || q.get("h12Motion") === "0" || window.__H12M__) return;
  const reducedMQ = matchMedia("(prefers-reduced-motion: reduce)"),
    c01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);

  /* cubic-bezier as a function of time */
  function bezier(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx,
      cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    return (t) => {
      if (t <= 0) return 0;
      if (t >= 1) return 1;
      let u = t;
      for (let i = 0; i < 6; i++) {
        const e = ((ax * u + bx) * u + cx) * u - t, d = (3 * ax * u + 2 * bx) * u + cx;
        if (Math.abs(e) < 1e-5 || Math.abs(d) < 1e-6) break;
        u = c01(u - e / d);
      }
      return ((ay * u + by) * u + cy) * u;
    };
  }
  const css = { enter: "cubic-bezier(.16,1,.3,1)", scene: "cubic-bezier(.76,0,.24,1)", ui: "cubic-bezier(.22,.61,.36,1)" },
    ease = { enter: bezier(0.16, 1, 0.3, 1), scene: bezier(0.76, 0, 0.24, 1), ui: bezier(0.22, 0.61, 0.36, 1),
      /* radius of a round window: soft start, even middle, the edge is still moving when it leaves the corners */
      window: bezier(0.55, 0.05, 0.35, 1),
      /* news globe <-> 05: moves off gently, long glide into place */
      zoom: bezier(0.42, 0.02, 0.2, 1) };
  /* seconds */
  const T = {
    ui: 0.36,
    line: 0.9,
    block: 1.1,
    leave: 0.54, // 0.6 x line
    stagger: 0.08,
    blocks: 0.16,
    window: 1.5,
    camera: 2.0,
  };

  /* A clock that runs 0 -> 1 and back at any moment: the rate is damped, so a change of mind turns round from where it is with a
     continuous speed. go(+1 | -1 | 0), step(dt) -> value; boost > 1 runs it faster (further wheel input). */
  function clock(seconds, back = seconds, lambda = 16) {
    const C = { t: 0, v: 0, dir: 0, boost: 1, seconds, back };
    C.go = (dir) => ((C.dir = dir), C);
    C.set = (t) => ((C.t = t), (C.v = 0), (C.dir = 0), C);
    C.step = (dt) => {
      dt = Math.min(0.12, Math.max(0, dt)); // a slow frame moves on in real time, a stall does not jump
      const want = C.dir > 0 ? C.boost / C.seconds : C.dir < 0 ? -C.boost / C.back : 0,
        k = Math.exp(-lambda * dt);
      C.t += want * dt + ((C.v - want) * (1 - k)) / lambda;
      C.v = want + (C.v - want) * k;
      if (C.t <= 0) (C.t = 0), C.v < 0 && (C.v = 0);
      if (C.t >= 1) (C.t = 1), C.v > 0 && (C.v = 0);
      return C.t;
    };
    C.busy = () => (C.dir > 0 ? C.t < 1 : C.dir < 0 ? C.t > 0 : false);
    return C;
  }

  /* The same idea for the moves that already count seconds themselves (lift cut, lake dive): tau 0 -> 1 with a damped rate.
     notch(d) = a further wheel notch in the same direction makes it faster (never longer to wait than before for a quick hand). */
  function pacer() {
    const P = { tau: 0, v: 1, dir: 1, boost: 1, last: 0 };
    P.step = (dt, span) => {
      dt = Math.min(0.12, Math.max(0, dt)); // a slow frame moves on in real time, a stall does not jump
      const want = P.dir * P.boost, k = Math.exp(-13 * dt);
      P.tau = Math.min(1, P.tau + (want * dt + ((P.v - want) * (1 - k)) / 13) / span);
      P.v = want + (P.v - want) * k;
      return P.tau;
    };
    P.notch = (size = 100) => {
      const t = performance.now();
      if (size >= 40 && t - P.last > 60) P.boost = Math.min(1.42, P.boost + 0.14);
      P.last = t;
    };
    return P;
  }
  /* what the scene modules take over when they start (their own dials keep the old values) */
  const tune = {
    lift: { time: 1.75, back: 1.4, t0: 0.05, t1: 0.92 },
    view: { arrivalSeconds: 2.5, turnSeconds: 2.4 }, // colour (was 6 s) and camera turn (3.5 s) run under the window instead of after it; arrival >= turn or the turn stops short
    dive: { h12: 1, time: 1.65, closeTime: 1.35, t0: 0.1, t1: 0.94 },
  };

  const off = {};
  for (const k of ["rise", "lift", "dive", "road", "news", "scroll"]) off[k] = q.get("h12" + k) === "0";
  const M = (window.__H12M__ = {
    ease,
    css,
    T,
    clock,
    pacer,
    tune,
    c01,
    /* true while this part of the motion layer is wanted; reduced motion keeps the page's own quiet behaviour */
    on: (part) => !off[part] && !reducedMQ.matches,
  });
  const st = html.style;
  st.setProperty("--h12-enter", css.enter);
  st.setProperty("--h12-scene", css.scene);
  st.setProperty("--h12-ui", css.ui);
  st.setProperty("--h12-t-ui", T.ui + "s");
  st.setProperty("--h12-t-line", T.line + "s");
  st.setProperty("--h12-t-leave", T.leave + "s");
  html.setAttribute("data-h12m", "");
  /* page scroll behind the wheel: a little closer to the hand (3.8 -> 4.4 per second, same curve) */
  if (!off.scroll && !reducedMQ.matches) {
    const R = window.__RISE_RHYTHM__, S = window.__SILK__;
    if (R && R.tune && R.tune.worldLambda > 0) R.tune.worldLambda = 4.4;
    if (S && S.worldLambda > 0) S.worldLambda = 4.4;
  }
  M.ready = true;
})();
