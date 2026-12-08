/* PHONE VIEW PICTURE (2026-12-08; client on the phone, index4: 「準備森林地景會卡住 森林地景改就一張圖」).
   On a phone, on a page with html[data-phone-view-pic] (index1-5-canyon-forest-rise-ui.html, published as index4), the view from above is ONE
   picture (images/phone-scenes/view.webp, the picture index6's phone scenes show) instead of the live 3D forest:
   - the page's head script sets html[data-phone-view-pic-on] on a phone (it reads screen, not innerWidth) unless ?viewPic=0. flow2-forest-atlas.js
     then never loads, builds or draws the 3D view: no 「正在準備森林地景…」 wait, no 7 MB download, no shader compile.
   - Forward: once the canyon has shown its third line (the journey asked past tune.cutAt), the canyon holds there, the picture fades in over it
     (a compositor cross-fade, tune.fadeMs) and under it the journey moves to the view's place (tune.viewAt), so the interface shows the view's copy.
     A jump further on (the menu, the pill) lands where it was sent once the picture is in.
   - Back: a swipe back from the view (the journey asked below tune.backAt; on a phone flow2-lift-cut.js answers the same swipe by sending the
     journey to its cut, picture one, ≈ 6.65–6.75) moves the journey under the picture to the canyon's third line (tune.canyonAt; a place asked
     further back, below tune.canyonAt − 0.5, e.g. a chapter from the menu, is kept), waits three drawn frames, then fades the picture out.
     For tune.holdMs after that jump every write is held at the canyon's line: the rest of the same swipe, and main.js writing back the target
     it read before the jump in the same frame, are not taken as more steps (they took the journey one line too far, or the picture back in).
   - The picture stays while the journey is at the view or later: the WHY sea and the later sections draw over it with their own layers.
   z: just above #gl (z 0), under the page's wash (2), copy and veil (7) and chrome, the same place as phone-scenes' #ps-view.
   ?viewPic=0 = the 3D view as before (set in the head). Dials: ?pvCut= ?pvView= ?pvBack= ?pvCanyon= ?pvFade= (ms) ?pvSrc=.
   Live: window.__PHONE_VIEW_PIC__ = { on, state, tune }. Desktop and pages without the attribute: nothing here runs. */
(() => {
  'use strict';
  const html = document.documentElement;
  if (!html.hasAttribute('data-phone-view-pic-on')) return;
  const Q = new URLSearchParams(location.search);
  const num = (k, d) => { const v = parseFloat(Q.get(k)); return Number.isFinite(v) ? v : d; };
  const tune = {
    cutAt: num('pvCut', 7.15),         /* the canyon's third line (CAPITAL FLOWS FORWARD) stands from ≈ 6.93 on a phone with the 3D view off */
    viewAt: num('pvView', 11.854),     /* the view from above at rest: KNOWLEDGE IN CONFLUENCE · WHERE VALUE CONNECTS */
    backAt: num('pvBack', 11.45),      /* back below this from the view = back to the canyon */
    canyonAt: num('pvCanyon', 6.93),   /* where the canyon comes back: its third line (CAPITAL FLOWS FORWARD, ≈ 6.4–7.15 on a phone) */
    fadeMs: Math.max(80, num('pvFade', 650)),
    holdMs: num('pvHold', 500),          /* after a jump back, the rest of that same swipe is not taken as more steps back */
    src: Q.get('pvSrc') || 'images/phone-scenes/view.webp?v=r3a'
  };
  const state = { phase: 'canyon', ins: 0, backs: 0, cancels: 0, decodeMs: null, hooked: false };
  window.__PHONE_VIEW_PIC__ = { on: true, state, tune };

  const style = document.createElement('style');
  style.textContent = '#pv-pic{position:fixed;left:0;top:0;width:100%;height:100%;object-fit:cover;object-position:50% 50%;z-index:1;pointer-events:none;'
    + 'opacity:0;visibility:hidden;will-change:opacity;transition:opacity var(--pv-fade,650ms) cubic-bezier(.25,.55,.3,1),visibility 0s linear var(--pv-fade,650ms)}'
    + '#pv-pic.is-on{opacity:1;visibility:visible;transition-delay:0s}#pv-pic.is-now{transition:none!important}';
  document.head.append(style);
  const img = new Image();
  img.id = 'pv-pic'; img.alt = ''; img.decoding = 'async'; img.setAttribute('aria-hidden', 'true');
  img.style.setProperty('--pv-fade', tune.fadeMs + 'ms');
  let ready = null;
  const mount = () => { if (!img.isConnected && document.body) document.body.append(img); };
  const load = () => {
    if (!ready) {
      const t0 = performance.now(); img.src = tune.src; mount();
      ready = img.decode().then(() => { state.decodeMs = Math.round(performance.now() - t0); }, () => { state.decodeMs = -1; });
    }
    return ready;
  };

  let J = null, wanted = NaN, timer = 0, token = 0;
  const raw = {};
  const jump = to => { raw.progress.set(to); raw.target.set(to); if (J) J.velocity = 0; };
  const later = (ms, f) => { clearTimeout(timer); timer = setTimeout(f, ms); };
  const frames = (n, f) => { const step = () => (--n <= 0 ? f() : requestAnimationFrame(step)); requestAnimationFrame(step); };

  function comeIn() {   /* the canyon holds at the cut; the picture fades in; under it the journey goes to the view (or further, if sent there) */
    if (state.phase === 'in' || state.phase === 'view') return;
    state.phase = 'in'; state.ins++;
    const my = ++token;
    load().then(() => requestAnimationFrame(() => {
      if (my !== token || state.phase !== 'in') return;
      img.classList.add('is-on');
      later(tune.fadeMs + 40, () => {
        if (my !== token || state.phase !== 'in') return;
        state.phase = 'view';
        jump(Math.max(tune.viewAt, Number.isFinite(wanted) ? wanted : 0)); wanted = NaN;
      });
    }));
  }
  function goBack(to) {   /* under the picture: the journey to the canyon, three drawn frames, then the picture fades out */
    state.phase = 'out'; state.backs++; state.outAt = performance.now(); state.outTo = to;
    const my = ++token;
    jump(to);
    frames(3, () => {
      if (my !== token || state.phase !== 'out') return;
      img.classList.remove('is-on');
      later(tune.fadeMs + 40, () => { if (my === token && state.phase === 'out') state.phase = 'canyon'; });
    });
  }
  function cancelIn() { state.phase = 'canyon'; state.cancels++; ++token; clearTimeout(timer); wanted = NaN; img.classList.remove('is-on'); }

  /* every write to the journey's target and progress passes here (the same hold flow2-forest-atlas.js's gate uses when the 3D view is on) */
  function filter(key, v) {
    if (!Number.isFinite(v)) return v;
    const ph = state.phase;
    if (ph === 'out' && performance.now() - state.outAt < tune.holdMs) return state.outTo;   /* right after the jump back: held (see the head) */
    if (ph === 'canyon' || ph === 'out') {
      if (v > tune.cutAt) { if (key === 'target') { wanted = v; comeIn(); } return tune.cutAt; }
      return v;
    }
    if (ph === 'in') {
      if (key === 'target') { if (v < tune.cutAt - .25) { cancelIn(); return v; } wanted = v; }
      return Math.min(v, tune.cutAt);
    }
    if (v < tune.backAt) { const to = v < tune.canyonAt - .5 ? v : tune.canyonAt; goBack(to); return to; }   /* view */
    return v;
  }
  /* chained over whatever accessors are there (rise.js, flow2-scope.js and the atlas's gate chain the same way). flow2-lift-cut.js does NOT chain:
     when it installs it puts its own accessors in place of every earlier one, so the hook waits for it, and a watch puts the hook back on top
     whenever the journey's accessors were replaced since (the lift cut's off() also deletes them all). */
  let mine = null;
  function hook() {
    J = window.__MONTIS_STUDY__.journey; mine = {};
    for (const key of ['target', 'progress']) {
      const d = Object.getOwnPropertyDescriptor(J, key); let value = d && 'value' in d ? d.value : undefined;
      const get = d && d.get ? () => d.get.call(J) : () => value, set = d && d.set ? v => d.set.call(J, v) : v => { value = v; };
      raw[key] = { get, set };
      const own = function (v) { set(filter(key, v)); };
      mine[key] = own;
      Object.defineProperty(J, key, { configurable: true, enumerable: true, get, set: own });
    }
    state.hooks = (state.hooks || 0) + 1;
  }
  const ours = () => { const d = Object.getOwnPropertyDescriptor(J, 'target'), e = Object.getOwnPropertyDescriptor(J, 'progress'); return !!(mine && d && e && d.set === mine.target && e.set === mine.progress); };
  const liftSettled = () => { const c = window.__FLOW2_LIFT_CUT__; return !c || !c.state || c.state.stage !== 'waiting'; };
  const t0 = performance.now();
  const watch = setInterval(() => {
    const study = window.__MONTIS_STUDY__;
    if (!study || !study.journey) { if (performance.now() - t0 > 90000) clearInterval(watch); return; }
    if (!state.hooked) {
      if (!liftSettled() && performance.now() - t0 < 30000) return;
      hook(); state.hooked = true;
      /* a start further on (a link into a later section): the picture is there at once */
      const p = raw.progress.get();
      if (p > tune.cutAt + .01) {
        load(); img.classList.add('is-now', 'is-on'); requestAnimationFrame(() => img.classList.remove('is-now'));
        state.phase = 'view'; if (p < tune.backAt) jump(tune.viewAt);
      }
      return;
    }
    if (study.journey !== J || !ours()) hook();
  }, 250);
  /* the picture is decoded early (after the opening has settled), so the first cross-fade never waits for it */
  const preload = () => setTimeout(load, 2500);
  if (document.readyState === 'complete') preload(); else addEventListener('load', preload, { once: true });
})();
