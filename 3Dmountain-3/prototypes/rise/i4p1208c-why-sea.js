/* RISE · the WHY sea after the dive (2026-11-22). Client: 「index1-5-canyon-forest-rise.html 俯視山谷結束後，如圖一這樣，放射光束圓點webgl打開接
   index1-5-flow.html 為何選擇我們這區塊的設計俯視海浪海鷗岩石」.

   The dive past FOUR PATHS (flow2-lake-dive.js: the zoom into the screen centre, the radial streaks, the soft lens circle) now opens on the
   WHY FINNOVATION sea of index1-5-flow.html instead of the placeholder block: finnovation-world.js's sea leg (waves seen from above, gulls,
   islands of rock, the four cards). The page's import map keeps the engine's own world inert (flow2-scope-world.js), so the canyon never pays
   for it; this file mounts the real world module itself, under another URL, a little before FOUR PATHS, and shows it inside the dive's own
   circle (same radius and feather, read from __FLOW2_LAKE_DIVE__.curve every frame): outside the circle the streaks keep flying, inside it is
   the sea. When the circle has covered the screen the sea is the page.
   Hand: flow2-lake-zoom.js's NEXT HOOK gives the wheel / keys / touch to the sea (take); up at its first card about two notches play the dive
   back and the circle closes on the view from above.
   Rise page only (html[data-rise-studio-pbr]). ?why=0 = the placeholder block as before. Dials: ?whyFade= ?whyRim= ?whyWarm=.
   Live: window.__FLOW2_NEXT__ = { state, tune, world }. */
(() => {
  'use strict';
  const Q = new URLSearchParams(location.search);
  const html = document.documentElement;
  if (Q.get('why') === '0' || Q.get('after') === '0' || !html.hasAttribute('data-rise-studio-pbr')) return;
  const num = (k, d) => { const v = parseFloat(Q.get(k)); return Number.isFinite(v) ? v : d; };
  /* RISE END (2026-12-03, team F; brief docs/rise-end/BRIEF-20261203.md): with html[data-rise-end] (?end=1 while it is built) the page does not end
     at the sea's last card: the world module's own sky leg follows (cloud deck → planet, team G's model in its slot → principles 1 and 2 → footer;
     the logo seal is left out). The world gets the riseEnd option (finnovation-world.js RISE_END: the hand-over, the planet slot); this file keeps
     the principles, sets #fiWorld[data-world-rise-end], the HUD chapter on the sky leg (05), and window.__RISE_END__ = { state, parts, go, jump }
     (dev: ?endGo=sea|sea-last|global|principles|principles2|contact lands there after load). Without the attribute nothing here changes. */
  const END = html.hasAttribute('data-rise-end');
  const EARTH_URL = '../rise-end/earth/i4p1208c-earth-model.js?v=g9-relief01';   /* team G (resolved against this file) */
  const reduced =(() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (error) { return false; } })();
  /* DROP (2026-11-22, client: 「轉場仿照 https://cosmicenterprises.co/ 這段」 + their pictures: a bead of light, then a water drop with the next world in
     it that grows over a picture streaming toward it, until it swallows the frame). Their method, read from the page: one full-screen pass that
     zoom-blurs the old picture toward the centre and shows the next world through a screen-space drop (magnified in the middle, pressed and split
     into colour at the rim, a window highlight on its skin). Here, in our own drawing: flow2-lake-dive.js draws the bead, the zoom blur and the
     brightening (tune.drop); the sea fills the drop at once (its mask is the drop: crisp, trembling a little while small), starts small inside it
     and opens up to full size (the sea's layer is scaled, never re-laid out), and the drop's skin is one picture drawn once (fresnel tint, a thin-film
     band, a colour split at the rim, a window highlight and a low arc of reflected light) moved by transform only. ?dive=lens = the lens dive as
     before; ?dropScale=1 = no opening-up; ?dropSkin=0 = no skin. */
  const DROP = Q.get('dive') !== 'lens' && !reduced;
  /* TILE (2026-11-24, client: 「轉場幫我改成 2025.oceanx.org 一模一樣 點擊按鈕的這種轉場特效」; their method, our drawing): a clean push in on the
     lake (no zoom blur, no streaks, no bead), and at the lake a framed survey tile of the next world rises with a fine graticule over it, and grows
     with the push until it fills the screen; the frame and grid melt away as it does. -ui page only; ?dive=drop = the water drop, ?dive=lens = the lens. */
  const TILE = DROP && document.documentElement.hasAttribute('data-rise-ui') && Q.get('dive') !== 'drop';
  /* INK SPREAD (2026-11-25, client: 「https://andersonmancini.dev/ 轉場暈開 改這種」 on index1-5-canyon-forest-rise-ui-enter-round.html):
     active ONLY with html[data-rise-ink-spread]; every other page keeps TILE's plain round opening untouched. */
  const INK_SPREAD = TILE && html.hasAttribute('data-rise-ink-spread');
  const SILK_FLOW = html.hasAttribute('data-rise-silk-flow');
  const OPT4 = html.hasAttribute('data-rise-opt4') && Q.get('opt4') !== '0';
  /* OPT 12-07 · team I (round 2, docs/perf/opt-1207/round2/I.md; client: 「現在轉過去有些來不及LOAD出現」): html[data-o7i] = data-opt1207 and not ?o7I=0.
     Measured: on a continuous scroll the sea world was not even loading when the dive opened (load() waited for five quiet polls in the view, or
     p > end − .9 plus an idle callback), so the dive opened on a sea that arrived 2–3 s later (photos 0/4, islands missing), and the Earth waited
     for a 2.5 s rest on the sea or the hand-over itself. With O7I the world is started as soon as the view from above has settled (OPT4's own
     'aerialSettled' trigger, nothing else of OPT4), and the Earth as soon as the sea is in, both in idle time. Same choreography and timing;
     only readiness moves earlier. */
  const O7I = html.hasAttribute('data-opt1207') && Q.get('o7I') !== '0';
  if (O7I) html.setAttribute('data-o7i', '');
  /* O7I2 (12-08, coordinator after publish 7: on a phone, a visitor who swiped the four strategies in ~2 s met the globe while the Earth was still
     loading, 0.8 s into the globe section on a cold load). Phones only (the world module's own phone rule, WORLD_MOBILE_PERFORMANCE, so it is the
     same 'phone' Earth); desktop keeps the 12-07 timing below. Two things, both only readiness:
     (1) the Earth is asked for when the dive opens, not 1.2 s after the sea is in: loadEarth() chains on the world's ready, so none of its work
         runs before the sea world is built; it starts the moment the sea world is, in the world's own idle queue;
     (2) once the dive is open and the world's own pictures have arrived, the Earth's modules are imported and its phone files are fetched into
         the HTTP cache, one at a time at low priority (earth-model.js fetches them one after another after ready; now they are local). Names follow
         earth-model.js for the default look (VER = EARTH_URL's v, the 1024 KTX2 map, East Asia picture + height, geo);
         skipped with any ?earth* dial. If team G renames them, this only fetches a few files twice.
     ?o7Iearth=0 = the 12-07 behaviour on phones too. */
  const O7I_PHONE = O7I && Q.get('o7Iearth') !== '0' && html.matches('[data-look="index1-5"]:not([data-opening-refinement])') &&
    (() => { const s = Math.min(screen.width, screen.height); return innerWidth <= 760 || s < 700 || (!!window.matchMedia?.('(pointer: coarse)')?.matches && s <= 900); })();
  const O7I_SRC = document.currentScript?.src || location.href;
  const warmInkInWorker = OPT4 || html.hasAttribute('data-rise-perf');
  /* CANYON BEAMS OFF (2026-11-25, client on the -ui page: 「山道往前的光束關閉」): the river's blue currents in the canyon (index1-5's follow-light-lines:
     meshes follow-current-0…4 in the canyon scene) are hidden; their group's own per-frame visibility is left alone. ?canyonBeams=1 = shown. */
  if (document.documentElement.hasAttribute('data-rise-ui') && Q.get('canyonBeams') !== '1') {
    let n = 0;
    const hideBeams = () => { const sc = window.__FLOW2_LIFT_CUT__?.canyon?.scene; let hid = 0;
      sc?.traverse?.(o => { if (/^follow-current-/.test(o.name || '') && o.material && o.material.visible !== false) { o.material.visible = false; hid++; } });   /* the material: the mesh's own visibility is set again elsewhere each frame */
      if (hid) S.canyonBeams = 'off (' + hid + ')'; return hid > 0; };
    const iv = setInterval(() => { if (hideBeams() || ++n > 240) clearInterval(iv); }, 500);
  }
  const T = {
    fadeIn: num('whyFade', DROP ? .03 : .3),   // share of the circle's growth over which the sea fades in inside it (the close lake water dissolves into it)
    rim: num('whyRim', DROP ? 0 : .5),         // the thin light ring at the circle's edge (0 = none)
    scale0: num('dropScale', .64),             // DROP: the sea's size inside the newborn drop (1 = full size from the start)
    skin: num('dropSkin', 1),                  // DROP: the skin's strength
    wobble: num('dropWobble', .06),            // DROP: the trembling of the small drop (share of its radius)
    /* FEATHER (2026-11-24, client on the -ui page: 「這塊圓形要羽化暈開感覺」): the drop's edge melts over this share of its radius and its skin is a soft
       blurred glow (no crisp meniscus, no colour-split rings). The -ui page only; the rise page keeps the crisp drop. ?dropFeather=0 = crisp. */
    feather: num('dropFeather', html.hasAttribute('data-rise-ui') ? .32 : 0),
    /* IRREGULAR (2026-11-24, client: 「要不規則暈開」): the feathered drop is a blot, not a circle: lobes round its outline (this share of its radius),
       a softness that changes round it, a mottled fringe, and a second blot spreading at its own pace so the outline keeps changing as it grows.
       -ui page only; ?dropIrr=0 = the round feathered drop. */
    irregular: num('dropIrr', html.hasAttribute('data-rise-ui') ? .26 : 0),
    /* RAYS (2026-11-24, client: 「這給他一點放射感打開」): the drop bursts open: spikes of the sea shoot out past its soft edge, longest while it opens,
       swallowed as it fills the screen. -ui page only (with the blot); ?dropRays=0 = none, ?dropRays=1.5 = longer. */
    rays: num('dropRays', html.hasAttribute('data-rise-ui') ? 1 : 0),
    fade0: .5, fade1: .85,   /* TILE: the frame and grid fade out between these shares of the growth */
    grid: Q.get('tileGrid') === '1',   /* TILE: the survey grid over the opening; 2026-11-25 client: 「俯視山谷轉場不需要網格」 → off (panel checkbox / ?tileGrid=1 = on) */   /* 11-24 later 「不規則範圍再大一點絲滑一點」: .16 → .26, broad lobes only, no grain */
    inkHalo: num('whyInkHalo', .92),   /* INK SPREAD: glowing cobalt-cerulean smoke halo intensity (0 = none) */
    inkAmp: num('whyInkAmp', .36),     /* INK SPREAD: billowing watercolor cloud irregularity */
    inkColor: '#1a68a4',               /* INK SPREAD: outer smoky halo primary color */
    inkMistColor: '#57ade0',           /* INK SPREAD: inner luminous mist highlight color */
    /* ISLAND GRASS (2026-11-24, client on the -ui page: 「這塊石頭上加點草」): moss and grass on the islands' gentle, higher ground. -ui page only;
       ?whyGrass=0 = bare rock as before, ?whyGrass=1.4 = more. */
    grass: num('whyGrass', html.hasAttribute('data-rise-ui') ? 1 : 0),
    grassP: [num('whyGrassFlat', .36), num('whyGrassScale', 2.2), num('whyGrassSparse', .1)],
    shiftPad: num('dropShift', .24),           // DROP: how far beside the first card's photo the small drop looks (short-side units; 0 = no slide)
    warm: num('whyWarm', html.hasAttribute('data-rise-opt2') && Q.get('opt2C') !== '0' && Q.get('opt2Cwhy') === '1' ? 2.6 : .9)      // journey units before FOUR PATHS at which the world is fetched and built   /* OPT2 C4 (team C, 2026-11-25): TEST ONLY, OFF by default: ?opt2Cwhy=1 = 2.6 (the world built while the visitor is still on the view). Measured: a visitor resting on the view then met a 1.4 s + 1.5 s freeze while the world was built there, worse than the 80-170 ms frames it saves in the dive; kept as a switch until that cost is understood (docs/perf/enter-round/OPT2-C.md) */
  };
  const S = { stage: 'idle', ready: false, entered: false, error: '', t: 0, r: 0, frames: 0, warmAt: 0, readyAt: 0 };
  const clamp01 = v => Math.min(1, Math.max(0, v)), sm = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const study = () => window.__MONTIS_STUDY__, dive = () => window.__FLOW2_LAKE_DIVE__;
  let W = null, job = null, root = null, ring = null, raf = 0, savedFlow, lastY = 0, movedAt = 0, moving = false;
  /* finnovation-world.js reads window.__SEA_FLOW__ (main.js's 06 → 07 bridge) to fade its sea in and to hold the wheel while the bridge runs.
     That bridge never opens on this page; while the sea is up the world sees a finished bridge instead (the real one is put back after). */
  const DONE_FLOW = { open: true, target: 1, amount: 1, velocity: 0, settle() { }, close() { } };
  /* THE LOOK (client 11-22: 「顏色是要改的跟第一幕水下和山道一樣的顏色」): the sea in the colours of the first act under water and of the canyon's
     river — steel blue, measured on screen: under water ≈ #39556e (hue 208, saturation .32, lightness .33), the canyon's river ≈ #273d57,
     its sky haze ≈ #667e9e. index1-5-flow.html's own sea reads ≈ #354e5e (hue 203, .28, .29): a little greener and darker. Its colour keys
     (world-ocean.js palette(): deep / lit / ink / foam, fog and cloud colours) are set to those blues; the grade is left as it is.
     ?whyLook=original = index1-5-flow.html's sea. */
  const ORIGINAL = Q.get('whyLook') === 'original';
  const LOOK = {
    valley: 0, deep: '#335473', lit: '#7fa1c2', ink: '#1e3550', foam: '#e3ecf5', glintColor: '#e8f0f8',
    seaFog: '#9fb3c8', seaCloudLit: '#f2f6fa', seaCloudShade: '#7487a6', seaSun: '#fff1e2',
    clouds: num('whyClouds', .4), cloudOpacity: .9, cloudShadow: .35,
    /* the water's detail as on the canyon's river (client 「水的細節跟礁石可以更符合山道的部分 有點草」): finer, calmer ripples and a broad soft
       sheen instead of scattered sparkle specks; the islands' stone as the canyon walls: cool grey, a little lighter (world-ocean ROCK_LOOK) */
    waveScale: num('whyWave', .62), rough: num('whyRough', 1), glint: num('whyGlint', .75), glintSize: num('whySheen', .85), glintKnee: num('whyKnee', 2.2),
    rockGrey: num('whyRockGrey', .5), rockCool: num('whyRockCool', .6), rockBright: num('whyRockBright', 1.12)
  };
  const GRADE_SAT = num('whySat', 1);
  /* BIG ISLAND (2026-11-22, client: 「河岸礁石 要一塊島嶼大一點」 + an aerial picture of one large rocky island with its surf): on desktop the
     sea's top-right island (world-ocean-islands.js FIXED_WIDE[1], .728 / .31, size .38) becomes one large island reaching into the corner, over the
     open water above the photo (the band below holds the copy and the cards).
     That file is generated (index1-5 build), so the change is made here: world-ocean.js hands its scene to window.__FLOW2_FINE_WORLD__.sea (unused
     on this page), and the island's pose is set again whenever the sea re-lays its islands. ?whyIsle=0 = as before; ?whyIsle=k,x,y,size,turn (k = the island, 0-5). */
  /* RISE UI (2026-11-23, client: 「島嶼太大縮小一點」): on index1-5-canyon-forest-rise-ui.html (html[data-rise-ui]) the big island is 72 % of its
     size (1.05 → .76), same place and turn; ?whyIsle=1,.58,.3,1.05,.38 = the size before. The rise page keeps 1.05. */
  const ISLE_SIZE = html.hasAttribute('data-rise-ui') ? .76 : 1.05;
  const ISLE = (() => { const v = Q.get('whyIsle'); if (v === '0') return null; const a = (v || '').split(',').map(Number); return a.length === 5 && a.every(Number.isFinite) ? a : [1, .58, .3, ISLE_SIZE, .38]; })();
  let grassMat = null;
  if (ISLE) {
    /* ISLAND GRASS: one extra layer in the islands' own shader (world-ocean-islands.js is generated, so it is patched here, at build time) */
    const grassIsles = (mat, THREE) => {
      if (!(T.grass > 0) || !THREE || !mat || !mat.fragmentShader || mat.userData.riseGrass) return;
      const A = 'uniform vec4 uRockLook;', B = 'albedo*=mix(vec3(1.),vec3(.90,.97,1.08),uRockLook.y)*uRockLook.z;';
      if (mat.fragmentShader.indexOf(A) < 0 || mat.fragmentShader.indexOf(B) < 0) { S.isleGrass = 'shader changed: skipped'; return; }
      mat.uniforms.uRiseGrass = { value: new THREE.Vector4(T.grassP[0], T.grassP[1], T.grassP[2], T.grass) };
      mat.fragmentShader = mat.fragmentShader.replace(A, A + ' uniform vec4 uRiseGrass;').replace(B, B + `
        // RISE-UI GRASS (why-sea.js): patches of grass and moss on the gentle, higher ground; steep faces stay rock.  uRiseGrass = flat from, patch scale, sparse, amount
        float gFlat=smoothstep(uRiseGrass.x,uRiseGrass.x+.28,landN.z), gHigh=smoothstep(.05,.38,form.b);
        float gA=texture2D(uNoise,vWorld*uRiseGrass.y+vec2(.13,.41)).r, gB=texture2D(uNoise,vWorld*uRiseGrass.y*5.3+vec2(.71,.17)).g;
        float grassK=clamp(gFlat*gHigh*smoothstep(uRiseGrass.z,uRiseGrass.z+.28,gA*.72+gB*.38)*uRiseGrass.w,0.,1.);
        vec3 grassCol=mix(vec3(.23,.35,.17),vec3(.42,.52,.26),gB)*(.78+.45*dot(t.rgb,vec3(.333)));
        albedo=mix(albedo,grassCol,grassK);`);
      grassMat = mat;
      mat.userData.riseGrass = true; mat.needsUpdate = true; S.isleGrass = 'on';
    };
    const bigIsle = ctx => {
      try { grassIsles(ctx?.islands, ctx?.THREE); } catch (error) { S.isleGrass = 'failed: ' + (error?.message || error); }
      try {
        const mesh = ctx?.scene?.children?.find(o => o.material && o.material === ctx.islands); const pose = mesh?.geometry?.getAttribute('aPose');
        if (!pose || pose.count < 6) return;
        let seen = -1;
        const fit = () => { if (pose.version === seen) return; const k = ISLE[0] | 0, home = [[-.744, .34], [.728, .31], [-.856, -.14], [.864, -.18], [-.416, -.45], [.448, -.49]][k];   /* FIXED_WIDE: patched only in the wide layout */
          if (home && Math.abs(pose.getX(k) - home[0]) < .02 && Math.abs(pose.getY(k) - home[1]) < .02) { pose.setXYZW(k, ISLE[1], ISLE[2], ISLE[3], ISLE[4]); pose.needsUpdate = true; S.isle = 'big'; } seen = pose.version; };
        const was = mesh.onBeforeRender; mesh.onBeforeRender = function (...args) { fit(); if (was) was.apply(this, args); };
        fit();
      } catch (error) { S.isle = 'failed: ' + (error?.message || error); }
    };
    const FW = window.__FLOW2_FINE_WORLD__;
    if (!FW) window.__FLOW2_FINE_WORLD__ = { sea: bigIsle };
    else { const prev = FW.sea; FW.sea = ctx => { try { prev?.(ctx); } finally { bigIsle(ctx); } }; }
  }

  { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'prototypes/rise/why-sea.css?v=8-ui-center'; document.head.append(l); }
  if (Q.get('whyCenter') === '0') html.setAttribute('data-rise-why-nocenter', '');   /* RISE UI (2026-11-23): the card block as before (why-sea.css, rise-ui page only) */
  /* DROP: the dive plays as a drop; under SILK_FLOW its curve and cadence match the canyon -> valley center opening */
  if (DROP) { const D0 = dive(); if (D0 && D0.tune) { D0.tune.drop = 1; if (TILE) Object.assign(D0.tune, { dropBlur: .26, beadGlow: 0, dropStreak: .35, dropLift: .5, dropFK: 0, dropRK: .3, dropP: SILK_FLOW ? 1.62 : 1.7, bead: .05, ...(SILK_FLOW ? { t0: .12, t1: .87 } : {}) });   /* 2026-11-25 client: 「原本的那個衝刺感要保留再配合現在的」: the zoom blur, streaks and lift of the drop dive stay with the round opening (only the bead is off) */ if (!TILE && T.feather > 0) D0.tune.dropFK = T.feather * .9; if (!TILE && T.irregular > 0) D0.tune.dropRK = 1 - T.irregular * 1.1; if (!Q.has('diveTime')) D0.tune.time = SILK_FLOW ? 1.38 : 1.8; if (!Q.has('diveBack')) D0.tune.closeTime = SILK_FLOW ? 1.08 : 1.3; } }
  /* SPEED DIALS (2026-11-25, client: 「俯視山谷轉場的速度要給我控制數值」): panel 「俯視山谷轉場速度」 on the -ui page: the way in from the canyon
     (td-transition.js tune, the same values as its own 「俯瞰轉場」 panel) and the way out (the tile / drop dive: flow2-lake-dive.js tune + the tile's fade).
     Kept in this browser and in 複製參數 JSON like the other panels. */
  if (html.hasAttribute('data-rise-ui')) {
    let outDone = false, inDone = false, tries = 0, outPanel = null;
    const addSpeedPanels = () => {
      const P = window.__FLOW2_PANEL__, D0 = dive(), cut = window.__FLOW2_LIFT_CUT__?.tune, round = window.__FLOW2_LIFT_CUT__?.round, master = window.__RISE_MASTER__?.tune, view = window.__RISE_STUDIO_FRAMING__;
      if (P && D0?.tune && !outDone) {
        outPanel = P.add({ id: 'rise-ui-dive', storageId: INK_SPREAD ? (SILK_FLOW ? 'rise-ui-dive-ink-silk1' : 'rise-ui-dive-ink-1') : 'rise-ui-dive-2', title: INK_SPREAD ? '俯視山谷轉場速度（離場・暈開）' : '俯視山谷轉場速度（離場）', tune: { dive: D0.tune, tile: T }, rows: [
          [INK_SPREAD ? '— 離開俯視山谷（水墨煙霧暈開開口・Anderson Mancini 風格）—' : '— 離開俯視山谷（圓形開口轉場到下一段）—'],
          ['轉場時間（秒）', 'dive.time', .5, 8, .05], ['往回時間（秒）', 'dive.closeTime', .4, 6, .05],
          ['開口出現時機（0～1）', 'dive.t0', .02, .6, .01], ['蓋滿畫面時機（0～1）', 'dive.t1', .4, .98, .01],
          ['開口放大曲線（大＝先慢後快）', 'dive.dropP', .6, 4, .05], ['開口起始大小', 'dive.bead', .005, .3, .005],
          ...(INK_SPREAD ? [['圓點暈開主色', 'tile.inkColor', 'color'], ['圓點內緣亮霧色', 'tile.inkMistColor', 'color'], ['暈開煙霧光暈強度', 'tile.inkHalo', 0, 1.6, .02]] : []),
          ['— 衝刺感 —'], ['放射模糊（0＝無）', 'dive.dropBlur', 0, .6, .01], ['速度線', 'dive.dropStreak', 0, 1.5, .01], ['外圈提亮', 'dive.dropLift', 0, 1.5, .01],
          ['顯示網格', 'tile.grid', 'checkbox'], ['網格開始淡出（0～1）', 'tile.fade0', 0, 1, .01], ['網格完全淡出（0～1）', 'tile.fade1', .05, 1, .01]],
          onChange: key => { if (key === 'tile.inkColor' || key === 'tile.inkMistColor') rebakeInkHalo(); } });
        outDone = true;
      }
      /* the way in: the canyon → top-down module loads later (when the canyon's end comes near), so its tab is added then */
      if (P && cut && ((master && view) || tries > 40) && !inDone) {   /* this page's way in: includes round/ink opening colors + brush/view dials */
        P.add({ id: 'rise-ui-enter', storageId: 'rise-ui-enter-2', title: '俯視山谷轉場速度（進場）', tune: { cut, ...(round ? { round } : {}), ...(master ? { master } : {}), ...(view ? { view } : {}) }, rows: [
          ...(round ? [
            ['— 圓點打開轉場（顏色與光暈）—'],
            ['圓點暈開主色', 'round.inkColor', 'color'],
            ['圓點內緣亮霧色', 'round.inkMistColor', 'color'],
            ['圓點光暈強度', 'round.inkHalo', 0, 1.6, .02],
            ['圓點轉場時間（秒）', 'round.time', .5, 8, .05],
            ['圓點往回時間（秒）', 'round.back', .4, 6, .05]
          ] : []),
          ...(view ? [['— 進入山谷時鏡頭旋轉 —'], ['鏡頭旋轉時間（秒；轉到定位，小＝快）', 'view.turnSeconds', .5, 12, .1], ['旋轉起點方位（度；和定鏡方位差越多轉越多）', 'view.entryAzimuth', 0, 360, .5], ['顏色蔓延時間（秒）', 'view.arrivalSeconds', 1.5, 10, .1]] : []),
          ['— 進入俯視山谷（從峽谷刷進來）—'], ['筆刷進場時間（秒）', 'cut.brushTime', .3, 4, .05], ['筆刷提早開始（越大越早）', 'cut.pre', 0, .6, .01],
          ...(master ? [['山谷帶速度進轉場（小＝不減速）', 'master.glidePow', 1, 2.6, .05], ['退回峽谷的筆刷時間（秒）', 'master.backTime', .3, 3, .05],
            ['河光・光幕出現的長度（秒）', 'master.lightSeconds', .3, 6, .05]] : [])],
          onChange: key => {
            if (!round) return;
            if (key === 'round.inkColor') { T.inkColor = round.inkColor; outPanel?.refresh?.('tile.inkColor'); rebakeInkHalo(); }
            else if (key === 'round.inkMistColor') { T.inkMistColor = round.inkMistColor; outPanel?.refresh?.('tile.inkMistColor'); rebakeInkHalo(); }
          } });
        inDone = true;
      }
      S.speedPanel = (outDone ? 'out' : '') + (inDone ? '+in' : '');
      return outDone && inDone;
    };
    if (!addSpeedPanels()) { const iv = setInterval(() => { if (addSpeedPanels() || ++tries > 600) clearInterval(iv); }, 500); }
  }

  /* ---------------- fetch and build the world near FOUR PATHS ---------------- */
  function load() {
    if (job) return job;
    S.stage = 'loading'; S.warmAt = Math.round(performance.now());
    if (warmInkInWorker && INK_SPREAD) ensureInkAssets(true);
    job = import('../index1-5-flow/js/i4p1208c-finnovation-world.js?v=rise-why5-end1-glide1').then(module => {
      const C = study()?.CONFIG || {};
      root = document.querySelector('#fiWorld');
      if (!root) throw new Error('#fiWorld missing');
      if (DROP && T.scale0 < 1) root.style.willChange = 'transform';   /* DROP: set once while hidden, so scaling the sea in the drop never changes how its parts are laid out */
      /* only the sea leg is ever opened here: the closing LOGO lake and the principles (the sky leg) are not built at all */
      for (const name of END ? ['logo'] : ['logo', 'principles']) root.querySelector(`[data-world-part="${name}"]`)?.remove();   /* RISE END: the principles stay */
      if (END) root.setAttribute('data-world-rise-end', '');
      else root.setAttribute('data-world-sea-only', '');   /* finnovation-world.js SEA_ONLY: the planet's pictures are not fetched */
      const ocean = ORIGINAL ? () => C.worldOcean : (() => { let base = null, out = null; return () => { if (C.worldOcean !== base || !out) { base = C.worldOcean; out = { ...(base || {}), ...LOOK }; } return out; }; })();
      const grade = ORIGINAL ? () => C.grade : (() => { let base, out = null; return () => { if (C.grade !== base || !out) { base = C.grade; out = { ...(base || {}), sat: (Number.isFinite(+base?.sat) ? +base.sat : 1) * GRADE_SAT }; } return out; }; })();
      W = module.mountWorld({ root, reducedMotion: reduced, grade, mist: () => C.mist, video: () => C.video, ocean, logo: () => C,
        ...(END ? { riseEnd: { earth: () => import(EARTH_URL), look: Q.get('earthLook') || undefined, switchC: num('endSwitch', .36) } } : {}) });
      return Promise.race([W.ready, new Promise(resolve => setTimeout(resolve, 20000))]);
    }).then(() => { S.ready = true; S.stage = 'ready'; S.readyAt = Math.round(performance.now()); prewarm(); })
      .catch(error => { S.error = String(error?.message || error); S.stage = 'failed'; console.warn('[why-sea]', error); });
    return job;
  }
  const endOf = J => { const e = window.__FLOW2_SCOPE__?.end; return Number.isFinite(e) ? Math.min(e, J.max) : J.max; };
  let aboveFor = 0;
  const warmTimer = setInterval(() => {
    const J = study()?.journey; if (!J || job) { if (job) clearInterval(warmTimer); return; }
    if (warmInkInWorker && INK_SPREAD && !inkBaked && window.__FLOW2_FOREST_ATLAS__?.state?.ready) ensureInkAssets(true);
    const cutPhase = window.__FLOW2_LIFT_CUT__?.state?.phase;
    /* O7I: when the stroke into the view starts, only FETCH the world's modules (the same URL load() imports, so the same module instance; nothing is
       built or drawn): measured 0.5 s (desktop, 40 Mbit/s) to 1.2 s (phone, 4G) of the sea's wait was this download, done only after the view settled */
    if (O7I && !S.o7iImport && cutPhase && cutPhase !== 'idle') { S.o7iImport = Math.round(performance.now()); import('../index1-5-flow/js/i4p1208c-finnovation-world.js?v=rise-why5-end1-glide1').catch(() => { }); }
    if (OPT4 && cutPhase && cutPhase !== 'idle' && html.dataset.flow2After !== 'opening') return;
    const td = window.__RISE_TD__?.state; aboveFor = td && td.scene && td.scene !== 'canyon' && !td.play ? aboveFor + 1 : 0;
    const aerialSettled = (OPT4 || O7I) && window.__FLOW2_FOREST_ATLAS__?.state?.view === 1 && (!cutPhase || cutPhase === 'idle');   /* O7I: start the sea once the view from above has settled */
    if (O7I && aerialSettled) S.o7i = 'world started in the view (' + Math.round(performance.now()) + ')';
    if (aerialSettled || aboveFor >= 5 || J.progress > endOf(J) - T.warm || html.dataset.flow2After === 'opening') {
      clearInterval(warmTimer);
      if (OPT4) setTimeout(load, 80);
      else if (window.requestIdleCallback) requestIdleCallback(() => load(), { timeout: 1200 }); else setTimeout(load, 60);
    }
  }, OPT4 ? 200 : 400);
  /* O7I: the Earth (team G's model, finnovation-world.js loadEarth: fetch, decode, upload, compile in the world's own idle queue) starts once the
     sea has been in for 1.2 s, in an idle moment, instead of after a 2.5 s rest without input or at the hand-over itself (measured: a visitor
     who keeps scrolling met the planet while it was still loading, with 60–228 ms frames in the hand-over). Started once; loadEarth is idempotent. */
  if (O7I && END) {
    let inSince = 0;
    const earthTimer = setInterval(() => {
      const dive = html.dataset.flow2After || 'off';
      if (!(dive === 'in' || (O7I_PHONE && dive === 'opening')) || !W) { inSince = 0; return; }   /* not S.entered: loadEarth itself waits for the world's ready, so a fast scroller's Earth no longer starts only once the sea has caught up */
      const now = performance.now();
      if (!inSince) { inSince = now; if (!O7I_PHONE) return; }
      if (!O7I_PHONE && now - inSince < 1200) return;   /* O7I2 (1): phones ask at once (it still runs only after the world's ready) */
      clearInterval(earthTimer);
      const re = W.riseEnd; if (!re || typeof re.loadEarth !== 'function') { S.o7iEarth = 'no loadEarth'; return; }
      const go = () => { try { re.loadEarth(); S.o7iEarth = (O7I_PHONE ? 'asked in the dive, runs after ready (' : 'started in the sea (') + Math.round(performance.now()) + ')'; } catch (error) { S.o7iEarth = 'failed: ' + (error?.message || error); } };
      if (window.requestIdleCallback) requestIdleCallback(go, { timeout: O7I_PHONE ? 300 : 1000 }); else setTimeout(go, 200);
    }, 400);
  }
  /* O7I2 (2): phones only; see the note at O7I_PHONE. Waits for the world's own sea pictures (clouds, ocean photo) so it never takes their bandwidth,
     at most 4 s after the dive opened; then one file at a time, low priority. */
  let o7iPrefetch = 0, o7iOpenedAt = 0, o7iSeen = 0, o7iObserver = null;
  if (O7I_PHONE && END) {
    /* an observer, not performance.getEntriesByType: the page makes more requests than the 250-entry resource buffer holds */
    try { o7iObserver = new PerformanceObserver(list => { for (const e of list.getEntries()) { if (/clouds-2k\.jpg/.test(e.name)) o7iSeen |= 1; else if (/ocean-(1280|2400)|ocean-1280-q90/.test(e.name)) o7iSeen |= 2; } }); o7iObserver.observe({ type: 'resource', buffered: true }); } catch (error) { o7iSeen = 3; }
    const prefetchTimer = setInterval(() => {
      const dive = html.dataset.flow2After || 'off';
      if (dive === 'opening' || dive === 'in') { o7iOpenedAt ||= performance.now(); o7iPrefetchEarth(o7iOpenedAt); }
      if (o7iPrefetch) clearInterval(prefetchTimer);
    }, 400);
  }
  function o7iPrefetchEarth(openedAt) {
    if (o7iPrefetch) return;
    if (performance.now() - openedAt < 4000 && o7iSeen !== 3) return;
    o7iPrefetch = 1; o7iObserver?.disconnect();
    if ([...Q.keys()].some(k => /^earth/.test(k))) { S.o7iPrefetch = 'skipped (?earth* dial)'; return; }
    const t0 = performance.now(), base = new URL(EARTH_URL, O7I_SRC), v = base.searchParams.get('v') || '';
    /* (the KTX2 loader and its transcoder are not here: the canyon's own KTX2 textures have loaded them long before) */
    const list = ['i4p1208c-earth-geo.bin', 'tex/i4p1208c-earth-color-1024-e.ktx2', 'tex/i4p1208c-earth-gen-eastasia-1024.webp', 'tex/i4p1208c-earth-gen-eastasia-h-1024.webp'].map(n => new URL(n + '?v=' + v, base).href);
    S.o7iPrefetch = 'fetching (' + Math.round(t0) + ')';
    import(EARTH_URL).catch(() => { });   /* the same specifier the world imports (RE.earth): one module */
    (async () => {
      let ok = 0;
      for (const u of list) { try { const r = await fetch(u, { priority: 'low' }); if (r.ok) { await r.arrayBuffer(); ok++; } } catch (error) { /* the Earth fetches it itself */ } }
      S.o7iPrefetch = ok + '/' + list.length + ' in ' + Math.round(performance.now() - t0) + ' ms (from ' + Math.round(t0) + ')';
    })();
  }

  /* ---------------- the circle ---------------- */
  function mask(r, f) {
    if (!root) return;
    blotOff();
    if (r == null) { root.style.removeProperty('-webkit-mask-image'); root.style.removeProperty('mask-image'); return; }
    const g = `radial-gradient(circle at 50% 50%, #000 ${Math.max(0, r - f).toFixed(1)}px, transparent ${Math.max(.5, r + f * .35).toFixed(1)}px)`;
    root.style.setProperty('-webkit-mask-image', g); root.style.setProperty('mask-image', g);
  }
  function setRing(r, k) {
    if (!(T.rim > 0)) return;
    if (!ring) {
      ring = document.createElement('div'); ring.className = 'rise-why-ring'; ring.setAttribute('aria-hidden', 'true');
      ring.style.cssText = 'position:fixed;left:50%;top:50%;width:2px;height:2px;border-radius:50%;pointer-events:none;z-index:40;opacity:0;' +
        'border:1px solid rgb(225 242 255 / .55);box-shadow:0 0 18px 2px rgb(170 220 255 / .45),inset 0 0 26px 2px rgb(170 220 255 / .35);will-change:transform,opacity';
      document.body.append(ring);
    }
    const o = clamp01(k * T.rim);
    ring.style.opacity = o.toFixed(3);
    if (o > .001) ring.style.transform = `translate(-50%, -50%) scale(${Math.max(.001, r).toFixed(2)})`;
  }

  /* ---------------- DROP: the drop's edge, its skin, the sea opening up inside it ---------------- */
  const SKIN_N = 1024, SKIN_R = 440;
  /* IRREGULAR: the blot's outline r(θ) and softness s(θ) as tables (1024 angles), and its mask picture (alpha only, drawn once at rest) */
  const BLOT_N = 512, BLOT_E = 2.1, BLOT_T = 1024, TAU = Math.PI * 2;
  const h1 = x => { const v = Math.sin(x * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  const blotTabs = [];
  function blotTab(seed) {
    if (blotTabs[seed]) return blotTabs[seed];
    const H = [[2, .26], [3, .36], [4, .24], [5, .14]].map(([k, a], i) => [k, a, h1(seed * 7.13 + i * 1.37) * TAU]);
    const P1 = h1(seed * 3.7 + .5) * TAU, P2 = h1(seed * 5.3 + .9) * TAU;
    const r = new Float32Array(BLOT_T), sf = new Float32Array(BLOT_T);
    for (let i = 0; i < BLOT_T; i++) {
      const th = i / BLOT_T * TAU; let v = 0; for (const [k, a, p] of H) v += a * Math.sin(k * th + p);
      r[i] = 1 + T.irregular * v;
      sf[i] = .55 + .9 * (.5 + .5 * Math.sin(2 * th + P1) * Math.cos(3 * th + P2));
    }
    return (blotTabs[seed] = { r, sf });
  }
  const blotURL = [], blotBusy = [];
  /* the burst: thin soft spikes from the centre, each its own length and width, fading toward the tip (alpha only, drawn once at rest) */
  let raysURL = null, raysBusy = false;
  function makeRays() {
    if (raysURL || raysBusy || !(T.rays > 0)) return;
    raysBusy = true;
    try {
      const N = 512, c = N / 2, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d');
      g.globalCompositeOperation = 'lighter';
      const R = n => h1(n * 3.17 + 11.3), K = 96;
      for (let i = 0; i < K; i++) {
        const th = (i + (R(i) - .5) * .8) / K * TAU, w = (.004 + .022 * Math.pow(R(i + 40), 2.2)) * TAU / 6, L = c * (.58 + .42 * R(i + 90)), a = .35 + .65 * R(i + 140);
        const gr = g.createRadialGradient(c, c, 0, c, c, L); gr.addColorStop(0, 'rgba(0,0,0,' + a + ')'); gr.addColorStop(.55, 'rgba(0,0,0,' + (a * .7).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr; g.beginPath(); g.moveTo(c, c); g.arc(c, c, L, th - w / 2, th + w / 2); g.closePath(); g.fill();
      }
      g.globalCompositeOperation = 'source-over';
      if ('filter' in g) { const t = document.createElement('canvas'); t.width = t.height = N; t.getContext('2d').drawImage(cv, 0, 0); g.clearRect(0, 0, N, N); g.filter = 'blur(2px)'; g.drawImage(t, 0, 0); g.filter = 'none'; }
      cv.toBlob(b => { raysBusy = false; if (b) raysURL = URL.createObjectURL(b); });
    } catch (error) { raysBusy = false; T.rays = 0; S.rays = 'failed: ' + (error?.message || error); }
  }
  function makeBlot(seed) {
    if (blotURL[seed] || blotBusy[seed] || !(T.irregular > 0)) return;
    blotBusy[seed] = true;
    try {
      const N = BLOT_N, c = N / 2, R = c / BLOT_E, { r, sf } = blotTab(seed), fw0 = Math.max(.08, T.feather || .24);
      const G = 7, L = new Float32Array((G + 1) * (G + 1)); for (let i = 0; i < L.length; i++) L[i] = h1(seed * 11.7 + i * .731);
      const noise = (x, y) => { const gx = (x / N * G) % G, gy = (y / N * G) % G, ix = gx | 0, iy = gy | 0, fx = gx - ix, fy = gy - iy, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy), o = iy * (G + 1) + ix;
        return (L[o] * (1 - sx) + L[o + 1] * sx) * (1 - sy) + (L[o + G + 1] * (1 - sx) + L[o + G + 2] * sx) * sy; };
      const cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'); const img = g.createImageData(N, N), D = img.data;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const dx = (x + .5 - c) / R, dy = (y + .5 - c) / R, d = Math.hypot(dx, dy);
        let a = 1;
        if (d > .02) {
          const i = ((Math.atan2(dy, dx) / TAU + 1) % 1 * BLOT_T) | 0, fw = fw0 * sf[i];
          const e = r[i] + (noise(x, y) - .5) * fw * .8;   /* the fringe bleeds a little further here and there (broad, smooth: no grain) */
          const t = Math.min(1, Math.max(0, (d - (e - fw)) / (2 * fw))); a = 1 - t * t * t * (t * (t * 6 - 15) + 10);
        }
        D[(y * N + x) * 4 + 3] = Math.round(a * 255);
      }
      g.putImageData(img, 0, 0);
      cv.toBlob(b => { blotBusy[seed] = false; if (b) blotURL[seed] = URL.createObjectURL(b); });
    } catch (error) { blotBusy[seed] = false; blotURL[seed] = null; T.irregular = 0; S.blot = 'failed: ' + (error?.message || error); }
  }
  let skin = null, skinFailed = false, scaled = '';
  function makeSkin() {
    const N = SKIN_N, c = N / 2, r = SKIN_R;
    const cv = document.createElement('canvas'); cv.width = cv.height = N;
    const g = cv.getContext('2d', { willReadFrequently: true }); if (!g) return null;   /* drawn on the CPU now, uploaded once (an accelerated canvas ran its blur on the frame the drop was born: 75 ms) */
    const blot = T.irregular > 0 ? blotTab(0).r : null;   /* IRREGULAR: the skin takes the blot's outline */
    const outline = (r1, ccw) => { if (!blot) { g.arc(c, c, r1, 0, TAU, !!ccw); return; }
      for (let j = 0; j <= 256; j++) { const k = ccw ? 256 - j : j, th = k / 256 * TAU, rr = r1 * blot[(k / 256 * BLOT_T | 0) % BLOT_T]; g[j ? 'lineTo' : 'moveTo'](c + Math.cos(th) * rr, c + Math.sin(th) * rr); } g.closePath(); };
    const disc = (r1, gr) => { g.fillStyle = gr; g.beginPath(); outline(r1); g.fill(); };
    const radial = (r0, r1, stops) => { const gr = g.createRadialGradient(c, c, r0, c, c, r1); for (const [o, col] of stops) gr.addColorStop(o, col); return gr; };
    /* the body: clear in the middle, the water's tint gathering toward the rim (fresnel), a bright meniscus on the skin */
    const soft = T.feather > 0;
    disc(r, soft ? radial(r * .45, r, [[0, 'rgba(196,232,244,0)'], [.6, 'rgba(196,232,244,.05)'], [.86, 'rgba(204,238,250,.16)'], [1, 'rgba(232,248,255,.3)']])
      : radial(r * .5, r, [[0, 'rgba(196,232,244,0)'], [.62, 'rgba(196,232,244,.05)'], [.86, 'rgba(204,238,250,.2)'], [.965, 'rgba(226,248,255,.48)'], [1, 'rgba(255,255,255,.95)']]));
    /* thin film: a band of shifting colour just inside the rim */
    if (g.createConicGradient && !blot) {
      const fc = document.createElement('canvas'); fc.width = fc.height = N; const f = fc.getContext('2d');
      const cg = f.createConicGradient(-.6, c, c); ['#ff9fd2', '#ffe39a', '#a6ffd0', '#8fd6ff', '#b9a2ff', '#ff9fd2'].forEach((col, i, a) => cg.addColorStop(i / (a.length - 1), col));
      f.fillStyle = cg; f.fillRect(0, 0, N, N);
      f.globalCompositeOperation = 'destination-in';
      const m = f.createRadialGradient(c, c, r * .86, c, c, r * .995); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(.6, 'rgba(0,0,0,.6)'); m.addColorStop(.85, 'rgba(0,0,0,.45)'); m.addColorStop(1, 'rgba(0,0,0,0)');
      f.fillStyle = m; f.fillRect(0, 0, N, N);
      g.globalAlpha = .45; g.drawImage(fc, 0, 0); g.globalAlpha = 1;
    }
    /* the colour split at the rim: warm just outside, cool just inside */
    if (!soft) {
      g.lineWidth = 3; g.strokeStyle = 'rgba(255,176,156,.34)'; g.beginPath(); g.arc(c, c, r * 1.006, 0, TAU); g.stroke();
      g.lineWidth = 4; g.strokeStyle = 'rgba(140,204,255,.3)'; g.beginPath(); g.arc(c, c, r * .975, 0, TAU); g.stroke();
    }
    /* a soft light just outside the skin (wider and fainter when feathered) */
    const glowR = soft ? 1.16 : 1.13;
    g.fillStyle = radial(r, r * glowR, [[0, soft ? 'rgba(222,246,255,.22)' : 'rgba(222,246,255,.42)'], [1, 'rgba(222,246,255,0)']]); g.beginPath(); outline(r * glowR); outline(r, true); g.fill('evenodd');
    /* the light on the skin: a soft window high on the left with a small sharp glint, a thin arc of reflected light low on the right */
    const spot = (x, y, rr, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(255,255,255,' + a + ')'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, rr, 0, TAU); g.fill(); };
    spot(c - r * .38, c - r * .42, r * .32, .34);
    g.save(); g.translate(c - r * .47, c - r * .5); g.rotate(-.75); g.scale(1, .42); spot(0, 0, r * .13, .8); g.restore();
    g.save(); if ('filter' in g) g.filter = 'blur(5px)'; g.lineCap = 'round'; g.lineWidth = r * .04; g.strokeStyle = 'rgba(236,250,255,.32)'; g.beginPath(); g.arc(c, c, r * .885, .3, 1.35); g.stroke(); g.restore();
    if (soft && 'filter' in g) {   /* FEATHER: the whole skin melts: one blur of the finished picture (drawn once, at rest) */
      const tmp = document.createElement('canvas'); tmp.width = tmp.height = N; const tg = tmp.getContext('2d'); tg.drawImage(cv, 0, 0);
      g.clearRect(0, 0, N, N); g.filter = 'blur(' + Math.round(10 + T.feather * 40) + 'px)'; g.drawImage(tmp, 0, 0); g.filter = 'none';
    }
    cv.className = 'rise-why-drop'; cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = 'position:fixed;left:50%;top:50%;width:' + N + 'px;height:' + N + 'px;pointer-events:none;z-index:40;opacity:0;will-change:transform,opacity';
    document.body.append(cv);
    return cv;
  }
  function setSkin(rx, ry, k) {
    if (!(T.skin > 0) || skinFailed) return;
    const o = clamp01(k * T.skin);
    if (!skin) { if (o < .002) return; try { skin = makeSkin(); } catch (error) { skin = null; } if (!skin) { skinFailed = true; return; } }
    if (o < .002) { if (skin.style.opacity !== '0') skin.style.opacity = '0'; return; }
    skin.style.opacity = o.toFixed(3);
    skin.style.transform = 'translate(-50%, -50%) scale(' + (rx / SKIN_R).toFixed(4) + ', ' + (ry / SKIN_R).toFixed(4) + ')';
  }
  function setXform(tx, v) {
    const next = v < .9995 || Math.abs(tx) > .25 ? 'translate(' + tx.toFixed(1) + 'px, 0) scale(' + v.toFixed(4) + ')' : '';
    if (next !== scaled && root) { scaled = next; root.style.transform = next; }
  }
  /* cx = the drop's centre in the sea's own (untransformed) px */
  let blotOn = '';
  function blotOff() {
    if (!blotOn || !root) return; blotOn = '';
    for (const k of ['-webkit-mask-size', 'mask-size', '-webkit-mask-position', 'mask-position', '-webkit-mask-repeat', 'mask-repeat', '-webkit-mask-composite', 'mask-composite']) root.style.removeProperty(k);
  }
  function maskDrop(rx, ry, f, cx, u) {
    if (T.irregular > 0) {
      if (!blotURL[0]) makeBlot(0); if (!blotURL[1]) makeBlot(1); if (T.rays > 0 && !raysURL) makeRays();
      if (blotURL[0]) {
        const two = !!blotURL[1], rays = !!raysURL && T.rays > 0;
        const v = 'url(' + blotURL[0] + ')' + (two ? ', url(' + blotURL[1] + ')' : '') + (rays ? ', url(' + raysURL + ')' : '');
        if (blotOn !== v) {
          blotOn = v; root.style.setProperty('-webkit-mask-image', v); root.style.setProperty('mask-image', v);
          root.style.setProperty('-webkit-mask-repeat', 'no-repeat'); root.style.setProperty('mask-repeat', 'no-repeat');
          root.style.setProperty('-webkit-mask-composite', 'source-over'); root.style.setProperty('mask-composite', 'add');
        }
        /* the second blot spreads at its own pace and drifts a little: the outline keeps changing as the drop grows */
        const ax = rx * BLOT_E, ay = ry * BLOT_E, uu = u || 0, kB = .84 + .2 * uu, ox = rx * .1 * Math.cos(1.3 + uu * 2.4), oy = ry * .09 * Math.sin(.7 + uu * 2.1);
        const px = n => n.toFixed(1) + 'px';
        const cy = innerHeight / 2;   /* px, not %: a mask-position percentage is of (box − picture), like a background's */
        let size = px(2 * ax) + ' ' + px(2 * ay), pos = px(cx - ax) + ' ' + px(cy - ay);
        if (two) { size += ', ' + px(2 * ax * kB) + ' ' + px(2 * ay * kB); pos += ', ' + px(cx - ax * kB + ox) + ' ' + px(cy - ay * kB + oy); }
        if (rays) {   /* RAYS: the burst reaches past the drop's edge, furthest while it opens (u .1 – .6), from the same centre */
          const kR = Math.max(rx, ry) * (1.15 + T.rays * (.55 + .9 * Math.sin(Math.PI * Math.min(1, uu / .75))));
          size += ', ' + px(2 * kR) + ' ' + px(2 * kR); pos += ', ' + px(cx - kR) + ' ' + px(cy - kR);
        }
        root.style.setProperty('-webkit-mask-size', size); root.style.setProperty('mask-size', size);
        root.style.setProperty('-webkit-mask-position', pos); root.style.setProperty('mask-position', pos);
        return;
      }
    }
    blotOff();
    const F = T.feather > 0 ? Math.max(f, T.feather * Math.min(rx, ry)) : 0;
    const g = F > 0
      ? 'radial-gradient(' + rx.toFixed(1) + 'px ' + ry.toFixed(1) + 'px at ' + cx.toFixed(1) + 'px 50%, #000 ' + Math.max(0, rx - F).toFixed(1) + 'px, rgba(0,0,0,.72) ' + Math.max(0, rx - F * .5).toFixed(1) + 'px, rgba(0,0,0,.38) ' + (rx - F * .05).toFixed(1) + 'px, rgba(0,0,0,.12) ' + (rx + F * .4).toFixed(1) + 'px, transparent ' + Math.max(.5, rx + F * .8).toFixed(1) + 'px)'
      : 'radial-gradient(' + rx.toFixed(1) + 'px ' + ry.toFixed(1) + 'px at ' + cx.toFixed(1) + 'px 50%, #000 ' + Math.max(0, rx - f).toFixed(1) + 'px, transparent ' + Math.max(.5, rx + f * .35).toFixed(1) + 'px)';
    root.style.setProperty('-webkit-mask-image', g); root.style.setProperty('mask-image', g);
  }
  /* the sea's first card has its photo (drawn by the world's WebGL, so it cannot fade with the cards) across the screen's centre: while the drop
     is small it looks at the water beside the photo, and slides to the composed view as it opens (their drop drifts to the centre the same way).
     Read once right after the world has entered (its layout is fresh then: no extra layout). */
  let shiftX = 0, shiftKey = '';
  if (OPT4) addEventListener('resize', () => { shiftKey = ''; }, { passive: true });
  function measureShift() {
    if (OPT4 && shiftKey === innerWidth + 'x' + innerHeight) return;
    shiftX = 0; if (!DROP || !root || !(T.shiftPad > 0)) return;
    try {
      const w = innerWidth, h = innerHeight, cx = w / 2, m = Math.min(w, h), pad = T.shiftPad * m;
      const ph = [...root.querySelectorAll('.fiwo-photo')].map(e => e.getBoundingClientRect()).find(r => r.width > 20 && r.right > 0 && r.left < w && r.bottom > 0 && r.top < h);
      if (!ph || !(ph.left - pad < cx && ph.right + pad > cx)) { shiftKey = w + 'x' + h; return; }
      const tx = (ph.left + ph.right) / 2 > cx ? cx - (ph.left - pad) : cx - (ph.right + pad);
      shiftX = Math.abs(tx) < w * .3 ? tx : 0;
      shiftKey = w + 'x' + h;
    } catch (error) { shiftX = 0; }
    S.dropShift = Math.round(shiftX);
  }
  /* one frame of the drop: c = the dive's curve, u = the drop's growth 0 → 1, m = the short side in px */
  /* TILE (v2, 2026-11-25, client: 「打開是圓形的並且有羽化效果你怎麼會是方形 我要一模一樣」): the opening is ROUND with a wide feathered edge (the
     next world fades into the zooming land, no frame), and a fine survey grid with brighter "+" marks every five cells lies over it, growing with
     the push and fading out with the same feather. The feather tightens as the opening grows so the sea covers the screen before the dive ends. */
  let tileEl = null;
  let crossFor = 0, crossUrl = '';   /* one small "+" (12 px) in the middle of a tile five cells wide: drawn at its own size, never stretched */
  const crossTile = big => { const b = Math.round(big); if (b !== crossFor) { crossFor = b; const h = b / 2;
    crossUrl = 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="' + b + '" height="' + b + '"><path d="M' + h + ' ' + (h - 6) + 'v12M' + (h - 6) + ' ' + h + 'h12" stroke="rgb(236,246,255)" stroke-opacity=".7" stroke-width="1.3"/></svg>') + '")'; } return crossUrl; };
  function tileFrameEl() {
    if (tileEl) return tileEl;
    tileEl = document.createElement('div'); tileEl.className = 'rise-why-tile'; tileEl.setAttribute('aria-hidden', 'true');
    tileEl.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:41;opacity:0;will-change:opacity;background-repeat:repeat';
    document.body.append(tileEl);
    return tileEl;
  }
  const featherMask = (r, cx, cy, solid) => {
    const p = v => (r * v).toFixed(1) + 'px';
    return 'radial-gradient(circle ' + r.toFixed(1) + 'px at ' + cx.toFixed(1) + 'px ' + cy.toFixed(1) + 'px, #000 ' + p(solid) + ', rgba(0,0,0,.86) ' + p(solid + (1 - solid) * .22) +
      ', rgba(0,0,0,.6) ' + p(solid + (1 - solid) * .45) + ', rgba(0,0,0,.3) ' + p(solid + (1 - solid) * .68) + ', rgba(0,0,0,.1) ' + p(solid + (1 - solid) * .86) + ', transparent ' + p(1) + ')';
  };
  /* ---------------- INK SPREAD (Anderson Mancini billowing watercolor cloud mask + feathered cobalt halo, ONLY with data-rise-ink-spread) ---------------- */
  const INK_N = 320, INK_E = 2.08;
  const inkMaskURL = [], inkHaloEl = [];
  let inkBaked = false;
  function inkHash2(x, y) { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123; return v - Math.floor(v); }
  function inkNoise2(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    const a = inkHash2(ix, iy), b = inkHash2(ix + 1, iy), c = inkHash2(ix, iy + 1), d = inkHash2(ix + 1, iy + 1);
    return (a + (b - a) * ux) + ((c + (d - c) * ux) - (a + (b - a) * ux)) * uy;
  }
  function inkFbm(x, y) {
    let v = 0, a = .52, px = x, py = y;
    for (let i = 0; i < 4; i++) {
      v += a * inkNoise2(px, py);
      const nx = (.8 * px + .6 * py) * 2.03 + 1.7, ny = (-.6 * px + .8 * py) * 2.03 + 9.2;
      px = nx; py = ny; a *= .48;
    }
    return v;
  }
  function parseHexRgb(hex, fb) {
    const s = String(hex || '').replace('#', '');
    if (!/^[0-9a-f]{6}$/i.test(s)) return fb;
    const n = parseInt(s, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function bakeInkLayer(seed) {
    const N = INK_N, c = N / 2, R = c / INK_E, amp = Math.max(.08, +T.inkAmp || .36);
    const sx = seed * 7.31 + 1.4, sy = seed * 4.19 + 2.8, sc = 1.95;
    const mainC = parseHexRgb(T.inkColor, [26, 104, 164]);
    const mistC = parseHexRgb(T.inkMistColor, [87, 173, 224]);
    const darkC = [Math.round(mainC[0] * .44), Math.round(mainC[1] * .36), Math.round(mainC[2] * .36)];
    const mCv = document.createElement('canvas'); mCv.width = mCv.height = N;
    const mCtx = mCv.getContext('2d'), mImg = mCtx.createImageData(N, N), mD = mImg.data;
    const hCv = inkHaloEl[seed] || document.createElement('canvas'); hCv.width = hCv.height = N;
    const hCtx = hCv.getContext('2d'), hImg = hCtx.createImageData(N, N), hD = hImg.data;
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const dx = (x + .5 - c) / R, dy = (y + .5 - c) / R, d = Math.hypot(dx, dy);
        const q1x = inkFbm(dx * sc + sx, dy * sc + sy);
        const q1y = inkFbm(dx * sc + sx + 5.2, dy * sc + sy + 1.3);
        const q2x = inkFbm(dx * sc * 1.4 + 1.70 * q1x + 1.7, dy * sc * 1.4 + 1.70 * q1y + 9.2);
        const q2y = inkFbm(dx * sc * 1.4 + 1.70 * q1x + 8.3, dy * sc * 1.4 + 1.70 * q1y + 2.8);
        const cloud = inkFbm(dx * sc * 1.1 + 1.85 * q2x, dy * sc * 1.1 + 1.85 * q2y);
        const wisp = inkNoise2(dx * sc * 3.2 + 2.3 * q2x, dy * sc * 3.2 + 2.3 * q2y);
        const n = cloud * .82 + wisp * .18;
        const edge = 1.0 + (n - .48) * (2.0 * amp);
        const sDist = d - edge;
        const fW = .34;
        // Alpha mask: silky billowing watercolor opening (1 inside -> 0 outside)
        const mt = clamp01((fW * .82 - sDist) / (fW * 1.42));
        const aMask = mt * mt * (3 - 2 * mt);
        const idx = (y * N + x) * 4;
        mD[idx + 3] = Math.round(aMask * 255);
        // Velvety smoky mist halo driven by T.inkColor / T.inkMistColor
        const haloO = Math.exp(-Math.pow((sDist - fW * .16) / (fW * 1.24), 2)) * (.56 + .52 * cloud);
        const haloI = Math.exp(-Math.pow((sDist + fW * .04) / (fW * .48), 2)) * (.48 + .56 * wisp);
        const shade = Math.exp(-Math.pow((sDist - fW * .52) / (fW * 1.05), 2)) * (.45 + .55 * cloud) * .42;
        const glowA = clamp01(haloO * .58 + haloI * .34);
        const totalA = clamp01(Math.max(glowA, shade) * .82);
        if (totalA > .004) {
          const wHi = clamp01(haloI * .78), wGlow = glowA / Math.max(Math.max(glowA, shade), 1e-4);
          const rCol = (darkC[0] * (1 - wGlow)) + (mainC[0] * (1 - wHi) + mistC[0] * wHi) * wGlow;
          const gCol = (darkC[1] * (1 - wGlow)) + (mainC[1] * (1 - wHi) + mistC[1] * wHi) * wGlow;
          const bCol = (darkC[2] * (1 - wGlow)) + (mainC[2] * (1 - wHi) + mistC[2] * wHi) * wGlow;
          hD[idx] = Math.min(255, Math.round(rCol));
          hD[idx + 1] = Math.min(255, Math.round(gCol));
          hD[idx + 2] = Math.min(255, Math.round(bCol));
          hD[idx + 3] = Math.round(totalA * 255);
        }
      }
    }
    mCtx.putImageData(mImg, 0, 0);
    inkMaskURL[seed] = mCv.toDataURL('image/png');
    hCtx.putImageData(hImg, 0, 0);
    if (!inkHaloEl[seed]) {
      hCv.className = 'rise-why-ink-halo';
      hCv.setAttribute('aria-hidden', 'true');
      hCv.style.cssText = 'position:fixed;left:50%;top:50%;width:' + N + 'px;height:' + N + 'px;pointer-events:none;z-index:41;opacity:0;will-change:transform,opacity;';
      document.body.append(hCv);
      inkHaloEl[seed] = hCv;
    }
  }
  let rebakeTimer = 0, cancelInkWorker = null;
  /* OPT4: compute the exact pixel-for-pixel 320x320 inkMask + inkHalo buffers inside an inline Blob Web Worker + async toBlob (0 ms main-thread block vs 398 ms freeze in S3). */
  function bakeInkWorker(seeds, force = false) {
    if (!INK_SPREAD || (cancelInkWorker && !force)) return false;
    if (typeof Worker !== 'function' || typeof Blob !== 'function') return false;
    cancelInkWorker?.();
    let wUrl;
    try {
      const N = INK_N, amp = Math.max(.08, +T.inkAmp || .36);
      const mainC = parseHexRgb(T.inkColor, [26, 104, 164]);
      const mistC = parseHexRgb(T.inkMistColor, [87, 173, 224]);
      const darkC = [Math.round(mainC[0] * .44), Math.round(mainC[1] * .36), Math.round(mainC[2] * .36)];
      const workerCode = `self.onmessage=function(e){
        const {seeds,N,INK_E,amp,mainC,mistC,darkC}=e.data;
        const c=N/2,R=c/INK_E,sc=1.95,fW=.34;
        const cl=v=>v<0?0:v>1?1:v;
        const h2=(x,y)=>{const v=Math.sin(x*127.1+y*311.7)*43758.5453123;return v-Math.floor(v);};
        const n2=(x,y)=>{const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,ux=fx*fx*(3-2*fx),uy=fy*fy*(3-2*fy);
          const a=h2(ix,iy),b=h2(ix+1,iy),cc=h2(ix,iy+1),d=h2(ix+1,iy+1);return (a+(b-a)*ux)+((cc+(d-cc)*ux)-(a+(b-a)*ux))*uy;};
        const fbm=(x,y)=>{let v=0,a=.52,px=x,py=y;for(let i=0;i<4;i++){v+=a*n2(px,py);const nx=(.8*px+.6*py)*2.03+1.7,ny=(-.6*px+.8*py)*2.03+9.2;px=nx;py=ny;a*=.48;}return v;};
        for(const seed of seeds){
          const sx=seed*7.31+1.4,sy=seed*4.19+2.8;
          const mD=new Uint8ClampedArray(N*N*4),hD=new Uint8ClampedArray(N*N*4);
          for(let y=0;y<N;y++){for(let x=0;x<N;x++){
            const dx=(x+.5-c)/R,dy=(y+.5-c)/R,d=Math.hypot(dx,dy);
            const q1x=fbm(dx*sc+sx,dy*sc+sy),q1y=fbm(dx*sc+sx+5.2,dy*sc+sy+1.3);
            const q2x=fbm(dx*sc*1.4+1.70*q1x+1.7,dy*sc*1.4+1.70*q1y+9.2),q2y=fbm(dx*sc*1.4+1.70*q1x+8.3,dy*sc*1.4+1.70*q1y+2.8);
            const cloud=fbm(dx*sc*1.1+1.85*q2x,dy*sc*1.1+1.85*q2y),wisp=n2(dx*sc*3.2+2.3*q2x,dy*sc*3.2+2.3*q2y);
            const n=cloud*.82+wisp*.18,edge=1.0+(n-.48)*(2.0*amp),sDist=d-edge;
            const mt=cl((fW*.82-sDist)/(fW*1.42)),aMask=mt*mt*(3-2*mt),idx=(y*N+x)*4;
            mD[idx+3]=Math.round(aMask*255);
            const haloO=Math.exp(-Math.pow((sDist-fW*.16)/(fW*1.24),2))*(.56+.52*cloud);
            const haloI=Math.exp(-Math.pow((sDist+fW*.04)/(fW*.48),2))*(.48+.56*wisp);
            const shade=Math.exp(-Math.pow((sDist-fW*.52)/(fW*1.05),2))*(.45+.55*cloud)*.42;
            const glowA=cl(haloO*.58+haloI*.34),totalA=cl(Math.max(glowA,shade)*.82);
            if(totalA>.004){
              const wHi=cl(haloI*.78),wGlow=glowA/Math.max(Math.max(glowA,shade),1e-4);
              hD[idx]=Math.min(255,Math.round((darkC[0]*(1-wGlow))+(mainC[0]*(1-wHi)+mistC[0]*wHi)*wGlow));
              hD[idx+1]=Math.min(255,Math.round((darkC[1]*(1-wGlow))+(mainC[1]*(1-wHi)+mistC[1]*wHi)*wGlow));
              hD[idx+2]=Math.min(255,Math.round((darkC[2]*(1-wGlow))+(mainC[2]*(1-wHi)+mistC[2]*wHi)*wGlow));
              hD[idx+3]=Math.round(totalA*255);
            }
          }}
          self.postMessage({seed,mBuf:mD.buffer,hBuf:hD.buffer},[mD.buffer,hD.buffer]);
        }
      };`;
      const blob = new Blob([workerCode], { type: 'application/javascript' });
      wUrl = URL.createObjectURL(blob);
      const wk = new Worker(wUrl);
      let left = seeds.length;
      const doneAll = () => {
        if (cancelInkWorker !== doneAll) return;
        cancelInkWorker = null;
        wk.terminate();
        URL.revokeObjectURL(wUrl);
      };
      cancelInkWorker = doneAll;
      wk.onmessage = ev => {
        if (cancelInkWorker !== doneAll) return;
        const { seed, mBuf, hBuf } = ev.data || {};
        try {
          const mCv = document.createElement('canvas'); mCv.width = mCv.height = N;
          mCv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(mBuf), N, N), 0, 0);
          mCv.toBlob(b => {
            if (cancelInkWorker !== doneAll) return;
            if (!b) { wk.onerror(); return; }
            try {
              const prev = inkMaskURL[seed];
              inkMaskURL[seed] = URL.createObjectURL(b);
              if (prev && prev.startsWith('blob:')) setTimeout(() => URL.revokeObjectURL(prev), 1500);
            } catch (err) {
              S.inkError = String(err?.message || err);
              wk.onerror();
              return;
            }
            if (--left === 0) { S.inkWorker = 'done'; doneAll(); }
          }, 'image/png');
          const hCv = inkHaloEl[seed] || document.createElement('canvas'); hCv.width = hCv.height = N;
          hCv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(hBuf), N, N), 0, 0);
          if (!inkHaloEl[seed]) {
            hCv.className = 'rise-why-ink-halo';
            hCv.setAttribute('aria-hidden', 'true');
            hCv.style.cssText = 'position:fixed;left:50%;top:50%;width:' + N + 'px;height:' + N + 'px;pointer-events:none;z-index:41;opacity:0;will-change:transform,opacity;';
            document.body.append(hCv);
            inkHaloEl[seed] = hCv;
          }
        } catch (err) {
          S.inkError = String(err?.message || err);
          wk.onerror();
        }
      };
      wk.onerror = () => {
        if (cancelInkWorker !== doneAll) return;
        doneAll();
        try { for (const s of seeds) if (!inkMaskURL[s] || force) bakeInkLayer(s); } catch (e) { S.inkError = String(e?.message || e); }
      };
      wk.postMessage({ seeds, N, INK_E, amp, mainC, mistC, darkC });
      return true;
    } catch (e) {
      if (cancelInkWorker) cancelInkWorker();
      else if (wUrl) URL.revokeObjectURL(wUrl);
      return false;
    }
  }
  function rebakeInkHalo() {
    if (!INK_SPREAD || !inkBaked) return;
    clearTimeout(rebakeTimer);
    rebakeTimer = setTimeout(() => {
      if (warmInkInWorker && bakeInkWorker([0, 1], true)) return;
      try { bakeInkLayer(0); } catch (e) {}
      requestAnimationFrame(() => { try { bakeInkLayer(1); } catch (e) {} });
    }, 80);
  }
  function ensureInkAssets(asyncStep = false) {
    if (!INK_SPREAD || (inkMaskURL[0] && inkMaskURL[1])) return;
    if (warmInkInWorker && asyncStep) {
      if (cancelInkWorker) return;
      if (!inkBaked && bakeInkWorker([0, 1])) { inkBaked = true; return; }
    }
    if (asyncStep) {
      if (inkBaked) return;
      inkBaked = true;
      try { if (!inkMaskURL[0]) bakeInkLayer(0); } catch (e) { S.inkError = String(e?.message || e); }
      requestAnimationFrame(() => {
        try { if (!inkMaskURL[1]) bakeInkLayer(1); } catch (e) { S.inkError = String(e?.message || e); }
      });
      return;
    }
    // A chapter jump can beat the worker. Use the original synchronous
    // path on the first visible frame so the ink never changes shape midway.
    cancelInkWorker?.();
    inkBaked = true;
    try {
      if (!inkMaskURL[0]) bakeInkLayer(0);
      if (!inkMaskURL[1]) bakeInkLayer(1);
    } catch (e) { S.inkError = String(e?.message || e); }
  }
  function inkHaloOff() {
    for (const el of inkHaloEl) if (el && el.style.opacity !== '0') el.style.opacity = '0';
  }
  function tileFrame(c, u, m) {
    const W = innerWidth, H = innerHeight, R = c.R * m;
    const grow = sm(.45, 1, u), r = R * (1 + 1.25 * grow), solid = .34 + .5 * grow;   /* a soft wide feather while small, tightening as it fills */
    const tx = shiftX * (1 - sm(.25, .7, u));
    const s = T.scale0 >= 1 && !tx ? 1 : Math.min(1, Math.max(T.scale0 + (1 - T.scale0) * sm(0, .55, u), 2.04 * (r + Math.abs(tx)) / W, 2.04 * r / H));
    if (INK_SPREAD) {
      ensureInkAssets();
      if (inkMaskURL[0] && inkMaskURL[1]) {
        const v = 'url(' + inkMaskURL[0] + '), url(' + inkMaskURL[1] + ')';
        if (blotOn !== v) {
          blotOn = v; root.style.setProperty('-webkit-mask-image', v); root.style.setProperty('mask-image', v);
          root.style.setProperty('-webkit-mask-repeat', 'no-repeat'); root.style.setProperty('mask-repeat', 'no-repeat');
          root.style.setProperty('-webkit-mask-composite', 'source-over'); root.style.setProperty('mask-composite', 'add');
        }
        const rBase = r * .78 / s, a0 = rBase * INK_E, kB = .86 + .18 * u, a1 = a0 * kB;
        const ox = rBase * .09 * Math.cos(1.1 + u * 2.2), oy = rBase * .08 * Math.sin(.6 + u * 1.9);
        const cx = W / 2 - tx / s, cy = H / 2, px = n => n.toFixed(1) + 'px';
        root.style.setProperty('-webkit-mask-size', px(2 * a0) + ' ' + px(2 * a0) + ', ' + px(2 * a1) + ' ' + px(2 * a1));
        root.style.setProperty('mask-size', px(2 * a0) + ' ' + px(2 * a0) + ', ' + px(2 * a1) + ' ' + px(2 * a1));
        root.style.setProperty('-webkit-mask-position', px(cx - a0) + ' ' + px(cy - a0) + ', ' + px(cx - a1 + ox) + ' ' + px(cy - a1 + oy));
        root.style.setProperty('mask-position', px(cx - a0) + ' ' + px(cy - a0) + ', ' + px(cx - a1 + ox) + ' ' + px(cy - a1 + oy));
        root.style.removeProperty('clip-path');
        setXform(tx, s);
        root.style.opacity = sm(0, .05, u).toFixed(3);
        cardsAt(sm(.45, .8, u));
        // Synchronized dual counter-rotating glowing cobalt-cerulean smoky halo canvases (0.05 ms GPU composite!)
        const hAmt = Math.max(0, +T.inkHalo || 0);
        const gate = sm(0, .10, u) * (1 - sm(.74, .98, u)) * hAmt;
        const sc0 = (r * .78 * INK_E * 2) / INK_N, sc1 = sc0 * kB;
        if (inkHaloEl[0]) {
          inkHaloEl[0].style.opacity = Math.min(1, gate * .95).toFixed(3);
          if (gate > .003) inkHaloEl[0].style.transform = 'translate(-50%,-50%) scale(' + sc0.toFixed(4) + ') rotate(' + (u * 14).toFixed(2) + 'deg)';
        }
        if (inkHaloEl[1]) {
          inkHaloEl[1].style.opacity = Math.min(1, gate * .72).toFixed(3);
          if (gate > .003) inkHaloEl[1].style.transform = 'translate(calc(-50% + ' + (ox * s).toFixed(1) + 'px),calc(-50% + ' + (oy * s).toFixed(1) + 'px)) scale(' + sc1.toFixed(4) + ') rotate(' + (-u * 11).toFixed(2) + 'deg)';
        }
        if (tileEl) tileEl.style.opacity = '0';
        return;
      }
    }
    blotOff(); inkHaloOff(); root.style.removeProperty('clip-path');
    const g = featherMask(r / s, W / 2 - tx / s, H / 2, solid);
    root.style.setProperty('-webkit-mask-image', g); root.style.setProperty('mask-image', g);
    setXform(tx, s);
    root.style.opacity = sm(0, .05, u).toFixed(3);
    cardsAt(sm(.45, .8, u));
    /* the grid: screen-space, centred where the opening is, cell size growing with it; same feather */
    const el = tileFrameEl(), fo = T.grid ? sm(0, .06, u) * (1 - sm(Math.min(T.fade0, T.fade1 - .01), T.fade1, u)) : 0;
    el.style.opacity = fo.toFixed(3);
    if (fo > .002) {
      const cell = Math.max(10, R * .062), big = cell * 5, ox = W / 2, oy = H / 2;
      const mod = (v, k) => ((v % k) + k) % k;
      el.style.backgroundImage = crossTile(big) + ',linear-gradient(rgb(160 200 236 / .16) 1px,transparent 1px),linear-gradient(90deg,rgb(160 200 236 / .16) 1px,transparent 1px)';
      el.style.backgroundSize = Math.round(big) + 'px ' + Math.round(big) + 'px,' + cell.toFixed(1) + 'px ' + cell.toFixed(1) + 'px,' + cell.toFixed(1) + 'px ' + cell.toFixed(1) + 'px';
      el.style.backgroundPosition = (mod(ox, big) - Math.round(big) / 2).toFixed(1) + 'px ' + (mod(oy, big) - Math.round(big) / 2).toFixed(1) + 'px,' + mod(ox, cell).toFixed(1) + 'px ' + mod(oy, cell).toFixed(1) + 'px,' + mod(ox, cell).toFixed(1) + 'px ' + mod(oy, cell).toFixed(1) + 'px';
      const gm = featherMask(r * .96, ox, oy, solid * .9);
      el.style.setProperty('-webkit-mask-image', gm); el.style.setProperty('mask-image', gm);
    }
  }
  function dropFrame(c, u, m) {
    if (TILE) return tileFrame(c, u, m);
    const wob = T.wobble * (1 - sm(0, .35, u)) * Math.sin(performance.now() * .0138);   /* ≈ 2.2 trembles a second while small, taut once grown */
    const R = c.R * m, rx = R * (1 + wob), ry = R * (1 - wob), f = Math.max(.75, c.F * m);
    /* the sea starts small inside the drop and opens up; never so small that the drop shows past its edge */
    const tx = shiftX * (1 - sm(.25, .7, u)), w = innerWidth;
    const s = T.scale0 >= 1 && !tx ? 1 : Math.min(1, Math.max(T.scale0 + (1 - T.scale0) * sm(0, .55, u), 2.04 * c.R * (1 + Math.abs(wob)), 2.04 * (Math.max(rx, ry) + Math.abs(tx)) / w));
    maskDrop(rx / s, ry / s, f / s, w / 2 - tx / s, u); setXform(tx, s);
    root.style.opacity = sm(0, T.fadeIn, u).toFixed(3);
    cardsAt(sm(.4, .78, u));
    setSkin(rx, ry, sm(0, .03, u) * (1 - sm(.5, .8, u)));
  }
  function dropOff() { setSkin(0, 0, 0); inkHaloOff(); setXform(0, 1); if (root) root.style.removeProperty('clip-path'); if (tileEl) tileEl.style.opacity = '0'; }
  /* the skin is drawn and shown at opacity .001 ahead of the drop (at the rest's prewarm, else in the dive's first frames), so its upload never lands on the drop's birth */
  function warmSkin(on) {
    if (INK_SPREAD && on) ensureInkAssets(SILK_FLOW);
    if (TILE) return;   /* OPT2: tileFrame never uses blot/rays/skin canvases (eliminates ~280 ms main-thread prewarm freeze & 1024x1024 canvas) */
    if (DROP && on && T.irregular > 0) { makeBlot(0); makeBlot(1); makeRays(); }
    if (!DROP || !(T.skin > 0) || skinFailed) return;
    if (!skin) { try { skin = makeSkin(); } catch (error) { skin = null; } if (!skin) { skinFailed = true; return; } }
    if (on) { skin.style.transform = 'translate(-50%, -50%) scale(.05)'; skin.style.opacity = '0.001'; } else skin.style.opacity = '0';
  }
  /* the sea's cards and labels come in once the drop is large (small, it shows only water: a card's straight edge in a small drop read as a hole, not a drop).
     Inline opacity on two layers (.fiw-viewport, .fiw-pins), never below .002 so they are rasterised before they show; '' = as the world has them. */
  let cards = null, cardsV = null;
  function cardsAt(v) {
    if (!DROP || !root) return;
    if (!cards) cards = [root.querySelector('.fiw-viewport'), root.querySelector('.fiw-pins')].filter(Boolean);
    const key = v == null ? 'off' : v >= 1 ? 'on' : Math.max(.002, v).toFixed(3);
    if (key === cardsV) return; cardsV = key;
    for (const e of cards) { e.style.opacity = key === 'off' || key === 'on' ? '' : key; e.style.willChange = key === 'off' ? '' : 'opacity'; }
  }

  /* the canyon engine draws nothing while the sea covers the screen (main.js FLOW2_COVER) */
  let covered = false;
  function cover(on) { if (on === covered) return; covered = on; window.__FLOW2_COVER__ = on; }
  /* the dive has finished before the sea is ready (a very fast visitor): its last picture, the navy, stands until it is, never the old placeholder */
  let veil = null;
  function setVeil(on) {
    if (on && !veil) {
      veil = document.createElement('div'); veil.className = 'rise-why-veil'; veil.setAttribute('aria-hidden', 'true');
      veil.style.cssText = 'position:fixed;inset:0;z-index:39;pointer-events:none;opacity:0;transition:opacity .5s ease;background:radial-gradient(120% 90% at 50% 0%,#10314f 0%,#0a1d33 46%,#061222 100%)';
      document.body.append(veil);
    }
    if (veil) requestAnimationFrame(() => { veil.style.opacity = on ? '1' : '0'; });
  }
  let waiting = false;
  /* the page HUD reads chapter 03 while the sea is up (flow2-hud.js follows .finnovation-ui[data-site-section]; the rail its aria-current) */
  let sectionWas = null;
  function chapter(on) {
    const ui = document.querySelector('.finnovation-ui'); if (!ui) return;
    if (on) { if (sectionWas == null) sectionWas = ui.dataset.siteSection ?? '1'; ui.dataset.siteSection = '2'; }
    else if (sectionWas != null) { ui.dataset.siteSection = sectionWas; sectionWas = null; }
    const i = ui.dataset.siteSection;
    ui.querySelectorAll('.fi-rail [data-section], .fi-menu-links [data-section]').forEach(b => { if (b.dataset.section === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
  }
  /* RISE END: document event 'rise-end:part' (detail { part, leg }) whenever the part changes ('journey' once the dive has closed) */
  let partWas = '';
  function endPart(p) { if (p === partWas) return; partWas = p; try { document.dispatchEvent(new CustomEvent('rise-end:part', { detail: { part: p, leg: W?.riseEnd?.leg || '' } })); } catch (error) { } }
  /* RISE END: while the sea is up the HUD reads 03 (chapter above); on the world's sky leg (planet, principles, footer) it reads 05 GLOBAL PRESENCE */
  function endSection(sky) {
    const ui = document.querySelector('.finnovation-ui'); if (!ui || sectionWas == null) return;
    const want = sky ? '4' : '2'; if (ui.dataset.siteSection === want) return;
    ui.dataset.siteSection = want;
    ui.querySelectorAll('.fi-rail [data-section], .fi-menu-links [data-section]').forEach(b => { if (b.dataset.section === want) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
  }
  function enter(quiet) {
    if (S.entered || !W) return;
    savedFlow = window.__SEA_FLOW__; window.__SEA_FLOW__ = DONE_FLOW;
    mask(0, 1); root.style.opacity = '0';
    W.enter(0, 'sea'); measureShift();
    S.entered = true; S.quiet = !!quiet;
    if (!quiet) { html.setAttribute('data-rise-why', 'on'); chapter(true); }
  }
  /* once, while the visitor rests on the view from above: the sea is drawn for a few frames behind a closed circle, so its programs are linked
     and its textures uploaded before the dive (measured: ≈ 1.8 s of first-use shader linking landed inside the dive otherwise) */
  function prewarm() {
    if (S.prewarmed || reduced) return;
    const go = () => {
      const J = study()?.journey;
      if ((html.dataset.flow2After || 'off') !== 'off' || S.entered) return;
      const cutPhase = window.__FLOW2_LIFT_CUT__?.state?.phase;
      if (OPT4 && cutPhase && cutPhase !== 'idle') { setTimeout(go, 200); return; }
      if (J && performance.now() - (J.lastInput || 0) < (OPT4 ? 500 : 900)) { setTimeout(go, 300); return; }
      S.prewarmed = performance.now();
      const finishPrewarm = () => {
        if ((html.dataset.flow2After || 'off') === 'off' && S.quiet) {
          warmSkin(false);
          if (OPT4 && SPLIT) stageOut(); else leave();
        }
        S.prewarmMs = Math.round(performance.now() - S.prewarmed);
      };
      const startDraw = () => {
        if ((html.dataset.flow2After || 'off') !== 'off' || S.entered) return;
        enter(true); warmSkin(true); cardsAt(0);
        if (OPT4 && root) root.style.opacity = '0.002';   /* OPT4: allow Chromium to rasterize #fiWorld behind mask(0,1) during prewarm instead of stalling T3 on frame 1 */
        let n = 0;
        const step = () => {
          const oc = W?.state?.ocean;
          const islandsWaiting = OPT4 && n < 40 && oc?.islands && !oc.islands.ready && !oc.islands.failed;
          const photosWaiting = OPT4 && n < 40 && Array.isArray(oc?.photos) && oc.photos.some(p => !p.ready);
          if (++n < 4 || islandsWaiting || photosWaiting) { requestAnimationFrame(step); return; }
          finishPrewarm();
        };
        requestAnimationFrame(step);
      };
      /* OPT4: stage prewarm entry body classes across frames (matching inSteps) so prewarm never hits a 56 ms combined restyle+measure frame in S3. */
      if (OPT4 && SPLIT) {
        const steps = [];
        if (!body.classList.contains('is-world')) steps.push(() => body.classList.add('is-world'));
        if (!body.classList.contains('is-world-dark')) steps.push(() => body.classList.add('is-world-dark'));
        steps.push(startDraw);
        qRun('prewarm', steps, () => (html.dataset.flow2After || 'off') === 'off' && !S.entered);
      } else {
        startDraw();
      }
    };
    setTimeout(go, OPT4 ? 220 : 600);
  }
  function leave() {
    if (!S.entered) return;
    if (!S.quiet) chapter(false);
    S.quiet = false;
    try { W.close(); } catch (error) { S.error = String(error?.message || error); }
    window.__SEA_FLOW__ = savedFlow; savedFlow = undefined;
    mask(null); root.style.opacity = ''; setRing(0, 0); dropOff(); cardsAt(null); cover(false); setVeil(false); waiting = false;
    S.entered = false; html.removeAttribute('data-rise-why'); html.removeAttribute('data-rise-why-moving'); moving = false;
  }
  /* SMOOTH (2026-11-22, client: 「俯視山谷>俯視橫移這區塊時候，不夠順暢」 → 「先修卡頓」). Measured on the rise page (high quality): each flip of a
     page-wide state restyles most of the document — data-flow2-after 25 ms (flow2-lake-zoom.js, four per trip), data-rise-why 23 ms (15 ms since
     why-sea.css lost its universal selector), body.is-world 22 ms, body.is-world-dark 12 ms, the HUD's section 11 ms — and the world's enter forces
     a layout (≈ 31 ms), its close ≈ 24 ms. They used to land together: two frames of 54–63 ms on the dive's first frames, 45 + 35 ms when the view
     from above is back. Now they are staged, one per frame with a free frame between: going in, inside the dive's first 17 % (the circle is not
     born yet, nothing of the sea shows); coming back, after the dive has closed. The world sets is-world / is-world-dark itself on its first frame;
     staged ahead of it (and taken off before its close) it finds them as it would have set them and leaves them. Nothing on screen changes.
     ?whySplit=0 = the old single-frame enter and leave. */
  const SPLIT = Q.get('whySplit') !== '0';
  const body = document.body;
  let queue = [], qRaf = 0, qKind = '';
  function qStop() { if (qRaf) cancelAnimationFrame(qRaf); qRaf = 0; queue = []; qKind = ''; }
  function qRun(kind, steps, valid) {
    qStop(); queue = steps; qKind = queue.length ? kind : ''; if (!queue.length) return;
    let skip = 1;   /* a free frame before each step (the frame that started the stage has its own work) */
    const tick = () => {
      qRaf = 0;
      if (!valid()) { qStop(); kick(); return; }
      if (skip-- > 0) { qRaf = requestAnimationFrame(tick); return; }
      const f = queue.shift(); try { f(); } catch (error) { S.error = String(error?.message || error); }
      skip = 1;
      if (queue.length) qRaf = requestAnimationFrame(tick); else qKind = '';
      S.staged = (S.staged || 0) + 1;
    };
    qRaf = requestAnimationFrame(tick);
  }
  function qFlush() { const list = queue; qStop(); for (const f of list) { try { f(); } catch (error) { S.error = String(error?.message || error); } } }
  const inSection = () => document.querySelector('.finnovation-ui')?.dataset.siteSection === '2';
  function enterWorld() {
    if (S.entered || !W) return;
    savedFlow = window.__SEA_FLOW__; window.__SEA_FLOW__ = DONE_FLOW;
    mask(0, 1); root.style.opacity = '0';
    W.enter(0, 'sea'); measureShift();
    S.entered = true; S.quiet = true;   /* shown by the next steps */
  }
  /* site-layout.css (shared by the index1-5 family) hides the footer's parts in the world with `html body.is-world .finnovation-ui .fi-footer >
     :not(.fi-sound)`: a last compound with nothing but a :not() makes each body.is-world flip restyle the whole document (measured 14 of its 20 ms).
     On this page only, the same rule names the footer's own children by class (same declarations, same specificity: :where adds none). */
  (function patchFooterRule() {
    if (!SPLIT) return;
    try {
      const foot = document.querySelector('.finnovation-ui .fi-footer'); if (!foot) return;
      const cls = [...foot.children].filter(e => !e.classList.contains('fi-sound')).map(e => e.classList[0]);
      if (!cls.length || cls.some(c => !c)) return;
      const SEL = 'html body.is-world .finnovation-ui .fi-footer > :not(.fi-sound)';
      for (const sheet of document.styleSheets) {
        let rules; try { rules = sheet.cssRules; } catch (error) { continue; }
        for (let i = 0; i < rules.length; i++) {
          if (rules[i].selectorText !== SEL) continue;
          const decl = rules[i].style.cssText;
          sheet.deleteRule(i);
          sheet.insertRule(`html body.is-world .finnovation-ui .fi-footer > :is(${cls.map(c => '.' + CSS.escape(c)).join(', ')}):where(:not(.fi-sound)) { ${decl} }`, i);
          S.footerRule = 'patched'; return;
        }
      }
    } catch (error) { S.footerRule = 'failed: ' + (error?.message || error); }
  })();
  function inSteps() {
    const steps = [];
    if (DROP && !TILE && !skin && !skinFailed && T.skin > 0) steps.push(() => warmSkin(true));
    if (!body.classList.contains('is-world')) steps.push(() => body.classList.add('is-world'));
    if (!body.classList.contains('is-world-dark')) steps.push(() => body.classList.add('is-world-dark'));
    if (!S.entered) steps.push(enterWorld);
    if (!html.hasAttribute('data-rise-why')) steps.push(() => html.setAttribute('data-rise-why', 'on'));
    if (!inSection() || S.quiet || !S.entered) steps.push(() => { if (S.entered) S.quiet = false; chapter(true); });
    return steps;
  }
  function stageOut() {
    if (END) endPart('journey');
    if (!SPLIT) { leave(); return; }
    if (qKind === 'out') return;
    /* frame N (the dive has closed; flow2-lake-zoom.js restyles the page for data-flow2-after = off in this frame): only what costs nothing */
    mask(0, 1); if (root) root.style.opacity = '0'; setRing(0, 0); dropOff(); cover(false); setVeil(false); waiting = false;
    if (moving) { html.removeAttribute('data-rise-why-moving'); moving = false; }
    const quiet = S.quiet, steps = [];
    if (body.classList.contains('is-world-dark')) steps.push(() => body.classList.remove('is-world-dark'));
    if (body.classList.contains('is-world')) steps.push(() => body.classList.remove('is-world'));
    if (S.entered) steps.push(() => {
      S.quiet = false;
      try { W.close(); } catch (error) { S.error = String(error?.message || error); }
      window.__SEA_FLOW__ = savedFlow; savedFlow = undefined;
      mask(null); root.style.opacity = ''; cardsAt(null); S.entered = false;
    });
    if (html.hasAttribute('data-rise-why')) steps.push(() => html.removeAttribute('data-rise-why'));
    if (!quiet) steps.push(() => chapter(false));
    qRun('out', steps, () => (html.dataset.flow2After || 'off') === 'off');
  }

  /* every frame while the dive plays (or the sea is up): the circle follows the dive's own */
  function frame() {
    raf = 0;
    const st = html.dataset.flow2After || 'off';
    S.stage = st === 'off' ? (S.ready ? 'ready' : S.stage) : st;
    if (!W || !S.ready) { if (st === 'off') { setVeil(false); waiting = false; } else raf = requestAnimationFrame(frame); return; }
    if (waiting) { waiting = false; enter(); mask(null); root.style.opacity = ''; setVeil(false); }
    if (st === 'off') { stageOut(); return; }
    if (qKind === 'out') qStop();   /* a new dive while the way back was still being tidied: the entry below picks up what is missing */
    const D = dive(), w = innerWidth, h = innerHeight, m = Math.min(w, h);
    const t = st === 'in' ? 1 : clamp01(D?.state?.t ?? 0);
    /* SMOOTH: before the circle is born the entry is staged over the next frames; from just before it, whatever is left happens at once */
    const early = SPLIT && !reduced && st === 'opening' && !!D && t < (+D.tune.t0 || .17) * .85;
    if (early && qKind !== 'in') { const steps = inSteps(); if (steps.length) qRun('in', steps, () => (html.dataset.flow2After || 'off') === 'opening'); }
    if (!early && qKind === 'in') qFlush();
    if (qKind !== 'in') {
      if (!S.entered) enter();
      else if (S.quiet) { S.quiet = false; html.setAttribute('data-rise-why', 'on'); chapter(true); }
    }
    S.t = t; S.frames++;
    /* moving between two cards? (the read at the right steps aside, why-sea.css) */
    if (st === 'in') { const sky = END && W.leg === 'sky', y = W.y, now = performance.now(); if (Math.abs(y - lastY) > .5) movedAt = now; lastY = y; const mv = !sky && now - movedAt < 160; if (mv !== moving) { moving = mv; html.toggleAttribute('data-rise-why-moving', mv); } if (END) { endSection(sky); endPart(W.riseEnd?.part || 'sea'); } }   /* RISE END: the sky leg is not the sea (no stepping aside; chapter 05) */
    else if (END) endPart('dive');
    if (!D || t >= D.tune.t1) { mask(null); root.style.opacity = ''; setRing(0, 0); if (DROP) { dropOff(); cardsAt(1); } S.r = -1; cover(st === 'in'); }
    else {
      const c = D.curve(t, w / h), u = clamp01((t - D.tune.t0) / (D.tune.t1 - D.tune.t0));
      /* SMOOTH: once the world has entered (the third staged step), the sea's page stands at opacity .002 behind the unborn circle (invisible: the mask is closed too),
         so its cards and type are rasterised now, while the dive has barely moved; at 0 the GPU rasterised them on the frame the circle is born
         (measured: a 42–55 ms frame, 17 ms of it in raster) */
      if (c.R <= .002) { mask(0, 1); root.style.opacity = SPLIT && S.entered && st === 'opening' ? '0.002' : '0'; setRing(0, 0); if (DROP) { if (S.entered && st === 'opening') { warmSkin(true); cardsAt(0); setXform(0, 1); } else dropOff(); } }
      else if (DROP && c.drop) dropFrame(c, u, m);
      else {
        mask(c.R * m, c.F * m);
        root.style.opacity = (reduced ? 1 : sm(0, T.fadeIn, u)).toFixed(3);
        setRing(c.R * m * 2, sm(.04, .3, u) * (1 - sm(.7, 1, u)));
      }
      S.r = c.R; cover(false);
    }
    raf = requestAnimationFrame(frame);
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
  new MutationObserver(kick).observe(html, { attributes: true, attributeFilter: ['data-flow2-after'] });

  window.__FLOW2_NEXT__ = {
    state: S, tune: T, get world() { return W; }, load, get grass() { return grassMat?.uniforms?.uRiseGrass?.value; },   /* .x flat from, .y patch scale, .z sparse, .w amount */
    get enabled() { return S.stage !== 'failed'; },
    /* flow2-lake-zoom.js: the dive has finished (on) / starts back (off) */
    show(on) {
      if (on && !(S.ready && W)) { waiting = true; setVeil(true); load(); kick(); return; }
      if (on) { enter(); mask(null); root.style.opacity = ''; setRing(0, 0); }
      kick();
    },
    /* the hand while the sea is up: true = taken; false (up at the first card) = the dive may play back */
    take(d) {
      if (!W || !S.entered) return d > 0;
      const r = W.take(d / Math.max(720, innerHeight * .85), 'wheel');
      return d > 0 ? true : r !== false;
    }
  };

  /* ---------------- RISE END: window.__RISE_END__ (team F; team U wires the -ui chrome with it) ----------------
     state : { part, leg, progress (0 → 1 from the sea's last card to the footer's end, sky leg units), depth (px from the sea's first card, runs on
             across both legs), hand (the hand-over, in the clouds' c: 0 → .36), earth ('idle'|'loading'|'model'|'globe'|'failed'), going, landedAt … }
             part: 'journey' (canyon / view from above) | 'dive' | 'sea' | 'sea-last' | 'clouds' (the deck, either leg) | 'global' | 'principles' |
             'principles2' | 'contact'
     go(part)  : glides there from wherever the visitor is (from the journey: to its end, the dive, then on); jump(part): lands there at once.
     ?endGo=<part> = jump(part) once after load (dev / captures; it also enters the gate). */
  if (END) {
    const PARTS = ['sea', 'sea-last', 'global', 'principles', 'principles2', 'contact'];
    const RS = { going: '', instant: false, startedAt: 0, landedAt: 0, landedPart: '', error: '', waiting: '' };
    let goTimer = 0;
    const up = () => !!(W && S.ready && S.entered && !S.quiet && (html.dataset.flow2After || 'off') === 'in');
    function travel(part, instant) {
      if (!PARTS.includes(part)) return false;
      clearInterval(goTimer); Object.assign(RS, { going: part, instant: !!instant, startedAt: Math.round(performance.now()), error: '' });
      const step = () => {
        if (up() && W.riseEnd) {
          clearInterval(goTimer); goTimer = 0;
          W.riseEnd.go(part, RS.instant); RS.going = ''; RS.landedAt = Math.round(performance.now()); RS.landedPart = part; return;
        }
        if (performance.now() - RS.startedAt > 240000) { clearInterval(goTimer); goTimer = 0; RS.error = 'timeout'; RS.going = ''; return; }
        const st = html.dataset.flow2After || 'off'; if (st !== 'off') return;   /* the dive is playing, or the sea is being prepared: wait */
        const G = window.__GATE__; if (G && G.state === 'ready' && typeof G.enter === 'function') { try { G.enter(false); } catch (error) { } }
        const J = study()?.journey, A = window.__FLOW2_AFTER__; if (!J || !A || !document.body.classList.contains('is-ready')) return;
        /* cold, the view from above is still compiling (≈ 25–45 s): its gate would pull the journey back to 9.41 and the dive would close again.
           Glide to the end meanwhile (the gate holds it) and jump only once the view is ready */
        const atlas = window.__FLOW2_FOREST_ATLAS__?.state;
        if (atlas && !atlas.ready && atlas.stage !== 'failed' && atlas.stage !== 'off') { if (J.target < J.max - .001) J.target = J.max; RS.waiting = 'view from above'; return; }
        RS.waiting = '';
        /* the page's own menu path to 03 (index1-5-canyon-forest-rise-ui.html, menu section 2): the journey to its end, then the dive; again every 3 s */
        const now = performance.now(); if (now - kickedAt < 3000) return; kickedAt = now;
        const R = window.__RISE__;
        if (R?.state?.state === 'gorge' && R.back) R.back();
        J.velocity = 0; J.target = J.max; J.progress = J.max;
        if (R?.state) R.state.state = 'after';
        setTimeout(() => { if ((html.dataset.flow2After || 'off') === 'off' && RS.going) A.set?.(1); }, 180);
      };
      let kickedAt = -1e9;
      goTimer = setInterval(step, 200); step();
      return true;
    }
    window.__RISE_END__ = {
      parts: PARTS,
      get state() {
        const st = html.dataset.flow2After || 'off', on = up(), w = on ? W.riseEnd?.state : null, e = W?.riseEnd?.state?.earth || (W ? 'idle' : 'not built');
        return { on: true, ready: !!(W && S.ready), stage: S.stage, part: on ? (w?.part || 'sea') : st === 'off' ? 'journey' : 'dive', leg: w?.leg || '',
          progress: w?.progress || 0, depth: w?.depth || 0, hand: w?.hand || 0, v: w?.v || 0, skyMax: w?.skyMax || 0, earth: e, earthOldMap: !!W?.riseEnd?.state?.earthOldMap, switches: w?.switches || 0, maxSwitchMs: w?.maxSwitchMs || 0, ...RS };
      },
      go: part => travel(part, false),
      jump: part => travel(part, true),
      /* QA frame strips: stand still at the clouds' c (0 = the sea's last card, .36 = the swap of legs, 1 = the deck gone); the end must be up */
      hold: c => up() && W.riseEnd ? W.riseEnd.hold(c) : false
    };
    const EG = Q.get('endGo');
    if (EG && PARTS.includes(EG)) { const kick0 = () => travel(EG, true); if (document.readyState === 'complete') kick0(); else addEventListener('load', kick0, { once: true }); }
  }
})();
