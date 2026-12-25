/* Phones with html[data-phone-lite]: pictures cover the 3D canyon, the scene under water and the view from above (phone-pics.js, phone-view-pic.js).
   Runs right after flow2-fine-journey (js/p3/d1-*.js) and before every module that dresses the canyon. Two jobs:
   1  the hooks __FLOW2_FINE_JOURNEY__.attach / .canyon: the modules still hand theirs in, but only the ones that carry the page's clock are called
      (flow2-lift-cut = the last one in js/p3/d5-*, flow2-forest-atlas, rise.js); rock, grass, water, gulls, rays, maps never start.
   2  the big canvas #gl: 4 % of the size, one flat deep blue, no programs, no draws. Its clock (main.js tick) runs on as before; never hide #gl.
   Then two small things for the time around it: a lost #gl context is ignored, and taps made before the page can answer are kept.
   ?phoneLite=0 = everything as before. The other half: phone-lite-canyon.js, phone-lite-rise.js. */
(() => {
  "use strict";
  const html = document.documentElement;
  if (!html.hasAttribute("data-phone-lite")) return;
  const host = window.__FLOW2_FINE_JOURNEY__ ||= {}, given = { attach: [], canyon: [] }, state = window.__PHONE_LITE__ = { on: true, called: { attach: [], canyon: [] }, paints: 0 };
  const chosen = (key) => {
    const all = given[key], cut = all.filter((h) => /\/js\/p3\/d5-/.test(h.src)).pop();
    return [cut, ...all.filter((h) => /\/flow2-forest-atlas\.js|\/rise\/rise\.js/.test(h.src))].filter(Boolean);
  };
  function mute({ renderer, composer } = {}) {
    if (!renderer || !composer || renderer.phoneLite) return;
    renderer.phoneLite = true;
    let key = "";
    const canvas = renderer.domElement, none = () => {};
    renderer.render = renderer.initTexture = none, renderer.compile = () => new Set(), renderer.compileAsync = (scene) => Promise.resolve(scene);
    composer.render = () => {
      const now = canvas.width + "x" + canvas.height;
      now !== key && (key = now, renderer.setRenderTarget(null), renderer.setClearColor(0x0b2f49, 1), renderer.clear(true, false, false), state.paints++);
    };
    document.addEventListener("visibilitychange", () => { key = ""; });
  }
  for (const name of ["attach", "canyon"]) {
    let busy = false;
    const run = (handles = {}) => {
      if (busy) return;
      busy = true;
      try {
        name === "attach" && mute(handles);
        for (const hook of chosen(name)) try {
          hook.run.call(host, handles), state.called[name].push(hook.src.replace(/^.*\/|\?.*$/g, ""));
        } catch (error) {
          console.warn("phone lite: " + name, error);
        }
      } finally {
        busy = false;
      }
    };
    /* while a classic script runs it is handing in its own hook: nothing to wrap */
    Object.defineProperty(host, name, { configurable: true, enumerable: true, get: () => document.currentScript ? void 0 : run, set(fn) { typeof fn == "function" && given[name].push({ run: fn, src: document.currentScript?.src || "" }); } });
  }
  const light = { install() {} };
  Object.defineProperty(window, "__FLOW2_CANYON_LIGHT__", { configurable: true, get: () => light, set() {} });
  window.__MONTIS_DPR_CAP__ = () => .04;
  /* a phone that takes the canvas away (memory, a long time in the background): nothing on it is seen, so the page must not fall back to text */
  document.getElementById("gl")?.addEventListener("webglcontextlost", (e) => { e.preventDefault(), e.stopImmediatePropagation(), state.lost = true; }, true);

  /* The cover lifts before the page behind is ready. A swipe made meanwhile is kept by rise.js (pendingDirection). A tap that nothing can answer yet
     (the whole interface asleep, or a button that travels: INDEX pill, menu line) is kept here and done as soon as the page can. */
  const GO = "[data-section],[data-h12-go],[data-go],.ru-prev,.ru-next";
  let down = null, tap = null;
  const asleep = () => document.querySelector(".finnovation-ui")?.inert || html.dataset.flow2Still === "on",
    answers = () => /^(ready|off|failed)/.test(window.__RISE__?.state?.stage || "") && !asleep(),
    press = (e) => { down = e.isPrimary ? [e.clientX, e.clientY] : null; },
    release = (e) => {
      if (down && e.isPrimary && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 12 && asleep()) { const at = down; tap = () => document.elementFromPoint(...at)?.closest("button,a"); }
      down = null;
    },
    click = (e) => {
      const goal = !answers() && e.target.closest?.(GO);
      goal && (e.preventDefault(), e.stopImmediatePropagation(), tap = () => goal);
    };
  addEventListener("pointerdown", press, { capture: true, passive: true }), addEventListener("pointerup", release, { capture: true, passive: true }), addEventListener("click", click, true);
  addEventListener("finnovation:opening-reveal", () => {
    const poll = setInterval(() => {
      if (!answers()) return;
      clearInterval(poll), removeEventListener("pointerdown", press, true), removeEventListener("pointerup", release, true), removeEventListener("click", click, true);
      tap && (state.kept = true, tap()?.click());
    }, 100);
  }, { once: true });
})();
