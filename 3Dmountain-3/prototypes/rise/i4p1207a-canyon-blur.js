/* CANYON BLUR — SAMPLE (2026-12-05 night). Client: 「做峽谷樣本」, after 「判斷四周模糊會比較省效能嗎 因為我其他區塊也想這樣」.
   Only with ?cblur=1 (desktop, window ≥ 760 px). Remove the CANYON BLUR line in index1-5-canyon-forest-rise-ui.html to undo.
   - Look: the canyon flight gets the view from above's edge blur. Same pyramid and oval as TD TILT in flow2-forest-atlas.js: 6 small passes
     at 1/2, 1/4, 1/8 size, each a 9-tap Gaussian read in 5 linear taps, plus one composite that mixes sharp → A → B → C by the oval.
   - Saving: the blur alone draws MORE (2 full-size passes here). What saves is drawing the canyon at a lower drawing scale while it is
     blurred; the blurred edges hide it. ?cscale=1.25 (default) · 1 = lower · 0 = keep the page's scale. The scale goes back on leaving.
   - Hook: __MONTIS_STUDY__.mainRenderPass.render. After the scene is drawn into the multisampled scene target (before the river dissolve,
     depth motion blur, cursor and bloom), the pyramid is built from it, composited into a full-size target and copied back.
     Scale: the fine drawing scale (__FLOW2_FINE_JOURNEY__.renderScale, 1.5× on a capable desktop) is capped while in the canyon, then a resize
     event is sent (main.js resize() asks renderScale again). Where the fine scale is not used (a high-DPI screen, lower tiers) nothing is lowered.
   - c3 (same night, client: 「山谷顏色照原本的 然後模糊用1.0倍的 另開一個html給我」): a page can switch this on by itself with
     <html data-cblur data-cblur-scale="1" data-cblur-scope="page"> (index1-5-canyon-forest-rise-ui-blur1x.html): the scale is then capped from the
     start for the whole page (the canyon AND the view from above, one size all the way, no resize at the hand-over); colours untouched.
     ?cblur=0 turns it off there, ?cscale= / ?cscope=canyon override.
   - c5 (same night, client: 「MAC手機都要處理」): (1) window.__MONTIS_DPR_CAP__ = () => the cap; main.js resize() takes it as a ceiling on the
     screen's OWN ratio too (DPR CAP), so a Mac's 2× screen (the page drew 1.65 there) and a phone (1.15) are lowered as well, not only the
     fine scale. (2) <html data-cblur-phone> lets it run on a narrow window (a phone); without it, as before (≥ 760 px only).
   - c6 (same night): the edges are blended straight into the scene target (EDGE below) instead of a full-size composite + copy back:
     the same picture, one full-size pass less. ?cblend=0 = the c5 way.
   - window.__CANYON_BLUR__ = { tune, state, set(on) }. Panel tab 「峽谷四周模糊」 (tabs show under automation only with ?panel=1).
   Report: docs/td-tilt/README.md (峽谷樣本). */
import * as THREE from 'three';

const Q = new URLSearchParams(location.search), HTML = document.documentElement;
const num = (v, d) => (v !== null && v !== '' && Number.isFinite(+v) ? +v : d);
const tune = { on: true, amount: .85, size: 1, focusY: .48, band: .12, soft: .34, sides: .45, bottom: .9, focusX: .5, scale: num(Q.get('cscale'), num(HTML.getAttribute('data-cblur-scale'), 1.25)), fade: .6 };
const SCOPE = Q.get('cscope') || HTML.getAttribute('data-cblur-scope') || 'canyon';   /* 'canyon' = capped only in the canyon · 'page' = capped all the time */
const state = { scope: SCOPE, stage: 'waiting', active: false, amount: 0, frames: 0, scaled: false, cap: 0, resizes: 0, scaleHook: '', error: '' };
window.__CANYON_BLUR__ = { tune, state, set(on) { tune.on = !!on; } };

const ready = () => new Promise(res => {
  const t0 = performance.now();
  const tick = () => {
    const S = window.__MONTIS_STUDY__;
    if (S && S.mainRenderPass && S.renderer) return res(S);
    if (performance.now() - t0 > 120000) return res(null);
    setTimeout(tick, 200);
  };
  tick();
});

(async () => {
  try {
    if (innerWidth < 760 && !HTML.hasAttribute('data-cblur-phone')) { state.stage = 'off: narrow window'; return; }
    const S = await ready(); if (!S) { state.stage = 'failed: no study handle'; return; }
    const r = S.renderer, MRP = S.mainRenderPass, host = window.__FLOW2_FINE_JOURNEY__;
    let capNow = 0;
    if (host && typeof host.renderScale === 'function') { const prev = host.renderScale; host.renderScale = function (a) { const s = +prev.call(this, a) || 0; return capNow > 0 && s > 0 ? Math.min(s, capNow) : s; }; state.scaleHook = 'fine scale'; }
    else state.scaleHook = 'none (no fine scale on this page)';
    /* c5 DPR CAP: main.js resize() also caps the screen's own ratio by this (a Mac's 2×, a phone); a main.js without the hook ignores it */
    window.__MONTIS_DPR_CAP__ = () => capNow; state.scaleHook += ' + dpr cap';
    const o = { depthBuffer: false, type: THREE.HalfFloatType }, rt = () => new THREE.WebGLRenderTarget(4, 4, o);
    const T = { a: rt(), a2: rt(), b: rt(), b2: rt(), c: rt(), c2: rt(), full: rt() };
    const VS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
    const BAD = 'equal(floatBitsToUint(v)&uvec4(0x7f800000u),uvec4(0x7f800000u))';   /* NaN / Inf: exponent bits all set (as TD NAN) */
    const mat = (uniforms, fs) => new THREE.ShaderMaterial({ uniforms, vertexShader: VS, fragmentShader: fs, depthTest: false, depthWrite: false, toneMapped: false });
    const blur = mat({ tDiffuse: { value: null }, uStep: { value: new THREE.Vector2() } },
      'varying vec2 vUv;uniform sampler2D tDiffuse;uniform vec2 uStep;vec4 s(vec2 u){vec4 v=texture2D(tDiffuse,u);return max(mix(v,vec4(0.),' + BAD + '),vec4(0.));}' +
      'void main(){vec2 o1=uStep*1.3846153846,o2=uStep*3.2307692308;gl_FragColor=s(vUv)*.2270270270+(s(vUv+o1)+s(vUv-o1))*.3162162162+(s(vUv+o2)+s(vUv-o2))*.0702702703;}');
    /* uTS = (amount, focus y, sharp half-band, soft reach) · uTS2 = (sides, bottom, focus x, aspect): the oval of TD TILT */
    const comp = mat({ tSharp: { value: null }, tA: { value: T.a.texture }, tB: { value: T.b.texture }, tC: { value: T.c.texture }, uTS: { value: new THREE.Vector4() }, uTS2: { value: new THREE.Vector4() } },
      'varying vec2 vUv;uniform sampler2D tSharp,tA,tB,tC;uniform vec4 uTS,uTS2;void main(){vec4 v=texture2D(tSharp,vUv);if(any(' + BAD + '))v=vec4(texture2D(tA,vUv).rgb,1.);' +
      'float dy=vUv.y-uTS.y;dy*=dy<0.?uTS2.y:1.;float dx=(vUv.x-uTS2.z)*uTS2.w*uTS2.x;float t=smoothstep(uTS.z,uTS.z+uTS.w,length(vec2(dx,dy)))*min(uTS.x,1.)*3.;' +
      'vec3 c=v.rgb;if(t>=.01){vec3 a=texture2D(tA,vUv).rgb;if(t<1.)c=mix(v.rgb,a,t);else{vec3 b=texture2D(tB,vUv).rgb;c=t<2.?mix(a,b,t-1.):mix(b,texture2D(tC,vUv).rgb,min(t-2.,1.));}}' +
      'gl_FragColor=vec4(c,v.a);}');
    const copy = mat({ tDiffuse: { value: T.full.texture } }, 'varying vec2 vUv;uniform sampler2D tDiffuse;void main(){gl_FragColor=texture2D(tDiffuse,vUv);}');
    /* c6 EDGE (same night): the oval drawn straight into the scene target, blended: alpha = min(t, 1), so mix(sharp, A, t) = A over sharp, and
       t ≥ 1 replaces the pixel; discarded where t < .01 (the sharp middle is left as drawn). Same picture as composite + copy, without the
       full-size composite and copy (2 full-size passes → 1, edges only). Scene alpha kept (alpha factors 0 / 1). The composite's NaN swap for a
       bad SHARP pixel is not done here (never seen in the canyon). tune.blend = false (?cblend=0) = the c5 way. */
    tune.blend = Q.get('cblend') !== '0';
    const edge = mat({ tA: { value: T.a.texture }, tB: { value: T.b.texture }, tC: { value: T.c.texture }, uTS: comp.uniforms.uTS, uTS2: comp.uniforms.uTS2 },
      'varying vec2 vUv;uniform sampler2D tA,tB,tC;uniform vec4 uTS,uTS2;void main(){' +
      'float dy=vUv.y-uTS.y;dy*=dy<0.?uTS2.y:1.;float dx=(vUv.x-uTS2.z)*uTS2.w*uTS2.x;float t=smoothstep(uTS.z,uTS.z+uTS.w,length(vec2(dx,dy)))*min(uTS.x,1.)*3.;' +
      'if(t<.01)discard;vec3 a=texture2D(tA,vUv).rgb,c=a;if(t>=1.){vec3 b=texture2D(tB,vUv).rgb;c=t<2.?mix(a,b,t-1.):mix(b,texture2D(tC,vUv).rgb,min(t-2.,1.));}' +
      'gl_FragColor=vec4(c,min(t,1.));}');
    Object.assign(edge, { transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendEquationAlpha: THREE.AddEquation,
      blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), blur); quad.frustumCulled = false;
    const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const draw = (m, target) => { quad.material = m; r.setRenderTarget(target); r.render(quad, cam); };

    /* the canyon: its scene is the one drawn, and the rise says so (not the opening, not the view from above) */
    const inCanyon = () => { const c = S.canyon, R = window.__RISE__; return !!(c && MRP.scene === c.scene && (!R || !R.state || R.state.state === 'canyon')); };
    /* drawing scale: capped while in the canyon (after the state held 300 ms, so a back-and-forth at the edge does not resize every frame) */
    let want = 0, wantSince = 0;
    const kick = () => setTimeout(() => { state.resizes++; window.dispatchEvent(new Event('resize')); }, 0);
    const scaleStep = (here, now) => {
      const cap = num(tune.scale, 0), w = (SCOPE === 'page' || here) && tune.on && cap > 0 ? cap : 0;
      if (w !== want) { want = w; wantSince = now; }
      if (now - wantSince < 300 || want === capNow) return;
      capNow = want; state.scaled = want > 0; state.cap = want; kick();
    };

    /* page scope: the cap from the start (before the canyon is ever drawn), one resize now */
    if (SCOPE === 'page' && tune.on && num(tune.scale, 0) > 0) { want = capNow = num(tune.scale, 0); state.scaled = true; state.cap = capNow; kick(); }
    /* the scale is also checked 4× a second outside the frame (the view from above may not draw through the main pass every frame) */
    setInterval(() => { try { scaleStep(inCanyon(), performance.now()); } catch (e) { } }, 250);

    let enterAt = -1;
    const frame = () => {
      const now = performance.now(), here = inCanyon();
      state.active = here;
      try { scaleStep(here, now); } catch (e) { if (!state.error) { state.error = 'scale: ' + String(e && e.message || e); console.warn('CANYON BLUR scale', e); } }
      if (!here || !tune.on) { enterAt = -1; state.amount = 0; return; }
      if (enterAt < 0) enterAt = now;
      const x = Math.min(1, (now - enterAt) / 1000 / Math.max(.01, num(tune.fade, .6)));
      const amt = Math.min(1, Math.max(0, num(tune.amount, 0))) * x * x * (3 - 2 * x);
      state.amount = amt; if (amt <= 0) return;
      const src = r.getRenderTarget(); if (!src || !src.texture || !src.depthTexture) return;   /* the multisampled scene target (it carries the depth) */
      const w = src.width, h = src.height;
      const sz = (t, d) => { const W = Math.max(1, Math.round(w / d)), H = Math.max(1, Math.round(h / d)); if (t.width !== W || t.height !== H) t.setSize(W, H); };
      const blendPath = tune.blend !== false; state.path = blendPath ? 'blend' : 'composite+copy';
      sz(T.a, 2); sz(T.a2, 2); sz(T.b, 4); sz(T.b2, 4); sz(T.c, 8); sz(T.c2, 8); if (!blendPath) sz(T.full, 1);
      const tone = r.toneMapping, auto = r.autoClear, k = Math.min(4, Math.max(.25, num(tune.size, 1)));
      const go = (from, dst, sx, sy) => { blur.uniforms.tDiffuse.value = from; blur.uniforms.uStep.value.set(sx * k / dst.width, sy * k / dst.height); draw(blur, dst); };
      try {
        r.toneMapping = THREE.NoToneMapping; r.autoClear = false;
        go(src.texture, T.a2, 1, 0); go(T.a2.texture, T.a, 0, 1); go(T.a.texture, T.b2, 1, 0); go(T.b2.texture, T.b, 0, 1); go(T.b.texture, T.c2, 1, 0); go(T.c2.texture, T.c, 0, 1);
        comp.uniforms.tSharp.value = src.texture;
        comp.uniforms.uTS.value.set(amt, num(tune.focusY, .48), Math.max(0, num(tune.band, .12)), Math.max(.01, num(tune.soft, .34)));
        comp.uniforms.uTS2.value.set(Math.max(0, num(tune.sides, .45)), Math.max(0, num(tune.bottom, .9)), num(tune.focusX, .5), w / Math.max(1, h));
        if (blendPath) draw(edge, src);   /* c6: straight into the scene target, edges only */
        else { draw(comp, T.full); draw(copy, src); }   /* back into the scene target: the passes after it read it as before (depth untouched: no depth test / write) */
        state.frames++;
      } finally { r.toneMapping = tone; r.autoClear = auto; r.setRenderTarget(src); }
    };
    const inner = MRP.render;
    MRP.render = function () {
      const out = inner.apply(this, arguments);
      try { frame(); } catch (e) { if (!state.error) { state.error = String(e && e.message || e); console.warn('CANYON BLUR', e); } }
      return out;
    };
    const P = window.__FLOW2_PANEL__;
    if (P && P.add) P.add({ id: 'canyon-blur', storageId: 'canyon-blur-v1', title: '峽谷四周模糊', tune,
      rows: [[SCOPE === 'page' ? '— 這一頁：峽谷四周模糊＋整頁（峽谷與俯視）解析度 ' + tune.scale + ' 倍 —' : '— 峽谷樣本：四周模糊＋降低畫面解析度（只在 ?cblur=1）—'], ['開（關＝原本的峽谷）', 'on', 'checkbox'],
        ['模糊強度', 'amount', 0, 1, .01], ['模糊大小', 'size', .25, 3, .05], ['清楚範圍', 'band', 0, .6, .01], ['過渡寬度', 'soft', .01, 1, .01],
        ['清楚中心：上下', 'focusY', 0, 1, .01], ['清楚中心：左右', 'focusX', 0, 1, .01], ['左右收窄', 'sides', 0, 2, .01], ['下方收窄', 'bottom', 0, 3, .01],
        [(SCOPE === 'page' ? '整頁' : '峽谷') + '畫面解析度（倍，0＝不降；原本：電腦 1.5、Mac 1.65、手機 1.15）', 'scale', 0, 2, .05], ['進峽谷淡入（秒）', 'fade', 0, 3, .05]] });
    state.stage = 'ready';
  } catch (e) { state.stage = 'failed'; state.error = String(e && e.message || e); console.warn('CANYON BLUR', e); }
})();
