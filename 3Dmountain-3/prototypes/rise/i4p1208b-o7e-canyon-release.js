/* o7e-canyon-release.js — OPT 12-07 · team E (P1; client: 「P1 幫我盡量修成沒有頓感」; brief docs/perf/opt-1207/BRIEF.md, report docs/perf/opt-1207/E.md).
   PHONES ONLY, index1-5-canyon-forest-rise-ui.html: html[data-opt1207] + html[data-rise-phone-canyon="on"]; ?o7E=0 = as before. Desktop never enters.

   Once the visitor has been in the WHY sea a moment (#gl draws nothing there: main.js skips the composer while the world covers the
   screen), the canyon's GPU copies are freed, a few per idle slice: its big vertex/index buffers (24 MB) and the sun's baked shadow map
   (32 MB). The CPU-side sources stay (typed arrays), so three.js can upload them again. Opt-in only (?o7Eparts=geo,shadow,atlas): the
   walls' macro atlas with the walls' own buffers (+40 MB; flow2-tex-ground.js API.o7e park: the walls read no atlas meanwhile = the
   procedural path) — its re-bake is the page's own one slice per frame, 0.2 s on a fast phone but 5-23 s on a 4x slowed CPU, longer than
   a quick way back from the sea, so by default it stays.
   Nothing the view from above, the sea or anything after it draws is freed. (Its photographs and terrain maps only with ?o7Eparts=tex...:
   10-16 MB for uploads of up to 75-320 ms on a 4x slowed CPU, so they stay by default.)
   They come back BEFORE the canyon can be seen again, as soon as the visitor turns back up anywhere after the dive (sea cards, Earth,
   principles, footer) or leaves the sea, one small slice per frame (right after the page's frame: what is left of a 60 Hz frame, ≤ 4 ms in
   the sea, ≤ 6 ms while the dive closes, at least one job; 12 ms at the view from above, where the way back into the canyon is one scroll away;
   ≤ SLICE_MB of uploads): (opt-in: first the walls' buffers and the atlas, baked again by flow2-tex-ground.js's own slices in the page's
   frames meanwhile), the buffers, each through a 3-vertex draw into a 1×1 target of a throw-away geometry that SHARES the
   canyon's attribute objects (three keys GL buffers by attribute: exactly the canyon's buffers are uploaded; it is emptied before its own
   dispose). The shadow map is baked by the page itself on its next canyon draw (three.js re-creates a freed map: needsUpdate), as it bakes
   it whenever the sun turns or settles.
   Safety net: three.js itself uploads anything still missing, synchronously, on the first draw that uses it (never a missing or black
   texture); if the canyon is drawn outside the sea before the atlas is back (a jump by the menu or the rail), the atlas is baked at once
   in that draw (API.o7e.now). Draws of the canyon scene while something is freed are counted (state.drawnWhile); what a stray draw at the
   sea took back (flow2-progressive.js's late stand-in draw) is freed again while the visitor goes on down (resweep).
   The RETURN TRIP design (flow2-tex-engine.js, 11-17: the canyon kept resident while the view from above covers it, so the way back has
   no hitch) is kept: nothing is freed before the sea is up, the restore starts at the first turn back up after the dive.
   Switches: ?o7E=0 off · ?o7Eparts=geo,shadow (default; add atlas for the walls atlas, tex for the pictures) · ?o7Eslice=2.5 (MB per slice) · ?o7Eauto=0 (by hand only).
   Live: window.__O7E__ = { state, release(), restore(), inventory(), check() }. */
(() => {
  'use strict';
  const Q = new URLSearchParams(location.search), html = document.documentElement;
  if (!html.hasAttribute('data-opt1207') || Q.get('o7E') === '0') return;
  const PARTS = new Set((Q.get('o7Eparts') || 'geo,shadow').split(',').map(s => s.trim()).filter(Boolean));
  const MIN_TEX = 512 * 512, MIN_GEO = 192 * 1024;
  const now = () => performance.now();
  const S = { stage: 'waiting', parts: [...PARTS].join(','), phase: 'idle', cycles: 0, held: 0, heldMB: 0, freedMB: 0, restoredMB: 0, forced: 0, forcedMs: [],
    releaseMs: [], restoreMs: [], slices: 0, maxSliceMs: 0, top: [], log: [] };
  const api = window.__O7E__ = { state: S, auto: Q.get('o7Eauto') !== '0' };
  const note = (k, v) => { S.log.push([Math.round(now()), k, v]); if (S.log.length > 60) S.log.shift(); };

  let SPH = null, H = null, items = null, queue = [], working = false, rt1 = null, cam1 = null, proxyScene = null, proxyMat = null, proxyMesh = null;
  const host = window.__FLOW2_FINE_JOURNEY__ ||= {};
  const before = host.canyon;
  host.canyon = function (h = {}) { try { return before?.call(this, h); } finally { try { setup(h); } catch (error) { S.stage = 'failed: ' + (error?.message || error); } } };

  function setup(h) {
    if (H || !h.canyon?.scene || !h.THREE || !h.renderer || h.lite) return;
    if (html.getAttribute('data-rise-phone-canyon') !== 'on') { S.stage = 'off (not a phone canyon)'; return; }
    H = { THREE: h.THREE, renderer: h.renderer, canyon: h.canyon };
    const { THREE } = H;
    rt1 = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: true, stencilBuffer: false });
    cam1 = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    /* the throw-away draw: position only, every vertex outside the clip volume (no fragment runs) */
    proxyMat = new THREE.RawShaderMaterial({ vertexShader: 'precision highp float;attribute vec3 position;void main(){gl_Position=vec4(position*0.,1.)+vec4(0.,0.,2.,0.);}', fragmentShader: 'precision lowp float;void main(){gl_FragColor=vec4(0.);}', depthTest: false, depthWrite: false });
    proxyScene = new THREE.Scene(); proxyScene.matrixWorldAutoUpdate = false;
    /* its program handed to the driver now (parallel compile), so the first restore slice never compiles */
    { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); g.boundingSphere = new THREE.Sphere();
      proxyMesh = new THREE.Mesh(g, proxyMat); proxyMesh.frustumCulled = false; proxyMesh.matrixAutoUpdate = false; proxyScene.add(proxyMesh);
      const r = H.renderer, prev = r.getRenderTarget(); try { r.setRenderTarget(rt1); r.compileAsync ? r.compileAsync(proxyScene, cam1).catch(() => { }) : r.compile(proxyScene, cam1); } catch (error) { } finally { r.setRenderTarget(prev); }
      H.warmGeo = g; }
    /* every draw of the canyon scene while something is out: counted; outside the sea, the safety net */
    const sc = H.canyon.scene, obr = sc.onBeforeRender;
    sc.onBeforeRender = function (...args) { if (S.phase !== 'idle' && !working) drawnWhile(args[2]); return obr.apply(this, args); };
    S.stage = 'ready';
    if (api.auto) watch();
  }

  /* ---------- what is freed ---------- */
  const imgSize = t => { const i = t.image; return i ? [i.width || i.naturalWidth || i.videoWidth || 0, i.height || i.naturalHeight || i.videoHeight || 0] : [0, 0]; };
  /* compressed pictures (KTX2, team F) too, when their transcoded levels are still held (three uploads those again) */
  const heldLevels = t => Array.isArray(t.mipmaps) && t.mipmaps.length > 0 && t.mipmaps.every(m => m && m.data && m.data.byteLength > 0);
  const plainTex = t => t && t.isTexture && !t.isRenderTargetTexture && !t.isCubeTexture && !t.isVideoTexture && !(t.isCompressedTexture && !heldLevels(t)) && !t.isCanvasTexture && !t.isFramebufferTexture && !t.isDepthTexture
    && !t.isDataArrayTexture && !t.isData3DTexture && t.mapping === 300 && t.version > 0 && t.source?.dataReady !== false && (() => { const [w, h] = imgSize(t); return w * h >= MIN_TEX; })()
    && (t.isCompressedTexture ? t.mipmaps[0].data.byteLength >= 65536 : t.isDataTexture ? !!t.image?.data : (typeof ImageBitmap !== 'undefined' && t.image instanceof ImageBitmap) || (typeof HTMLImageElement !== 'undefined' && t.image instanceof HTMLImageElement));
  const texMB = t => { if (t.isCompressedTexture) return t.mipmaps.reduce((s, m) => s + m.data.byteLength, 0) / 1048576; const [w, h] = imgSize(t); const bpp = t.type === 1016 ? 8 : t.type === 1015 ? 16 : 4; return w * h * bpp * (t.generateMipmaps && t.minFilter !== 1006 && t.minFilter !== 1003 ? 4 / 3 : 1) / 1048576; };
  const attrArray = a => a && (a.isInterleavedBufferAttribute ? a.data?.array : a.array);
  const geoMB = g => { let b = 0; for (const k in g.attributes) b += attrArray(g.attributes[k])?.byteLength || 0; if (g.index) b += g.index.array?.byteLength || 0; return b / 1048576; };
  const plainGeo = (g, walls) => {
    if (!g || !g.isBufferGeometry || (g.attributes.aF2gUV && !walls)) return false;   /* the walls: their attributes are shared by the walls atlas bake (flow2-tex-ground.js): freed only with it (part 'atlas') */
    if (Object.keys(g.morphAttributes || {}).length) return false;
    for (const k in g.attributes) if (!attrArray(g.attributes[k])?.length) return false;   /* e.g. the grass: its arrays are dropped after the upload */
    if (g.index && !g.index.array?.length) return false;
    return geoMB(g) * 1048576 >= MIN_GEO;
  };
  let skipped = null;
  function inventory() {
    const { renderer, canyon } = H, props = renderer.properties, tex = new Map(), geos = new Map(), walls = new Map(), lights = []; skipped = null;
    const ATLAS = PARTS.has('atlas') && !!window.__FLOW2_TEX_GROUND__?.o7e;
    const addTex = (t, who) => { if (plainTex(t) && props.get(t).__webglInit) { const e = tex.get(t) || { t, mb: texMB(t), by: [] }; if (e.by.length < 3) e.by.push(who); tex.set(t, e); } };
    canyon.scene.traverse(o => {
      if (o.isLight && o.castShadow && o.shadow?.map) lights.push(o);
      if (!(o.isMesh || o.isLine || o.isPoints)) return;
      if (o.geometry && !plainGeo(o.geometry) && geoMB(o.geometry) > .2) (skipped ||= new Map()).set(o.geometry, [+geoMB(o.geometry).toFixed(2), o.name || o.type, o.geometry.attributes.aF2gUV ? 'walls (atlas bake shares)' : 'array dropped / morph / small']);
      if (ATLAS && o.geometry?.attributes?.aF2gUV && plainGeo(o.geometry, true)) { const e = walls.get(o.geometry) || { g: o.geometry, mb: geoMB(o.geometry), by: [], walls: true }; e.by.push(o.name || o.type); walls.set(o.geometry, e); return; }
      if (PARTS.has('geo') && plainGeo(o.geometry)) { const e = geos.get(o.geometry) || { g: o.geometry, mb: geoMB(o.geometry), by: [] }; e.by.push(o.name || o.type); geos.set(o.geometry, e); }
      if (!PARTS.has('tex')) return;
      for (const m of [].concat(o.material || [])) {
        if (!m) continue;
        for (const k in m) { const v = m[k]; if (v && v.isTexture) addTex(v, (o.name || o.type) + '.' + k); }
        /* the program's own uniforms too: what onBeforeCompile added (the terrain maps, the cliff photographs) lives only there */
        for (const U of [m.uniforms, props.get(m).uniforms]) if (U) for (const k in U) { const v = U[k]?.value; if (v?.isTexture) addTex(v, (o.name || o.type) + '.u.' + k); else if (Array.isArray(v)) for (const x of v) if (x?.isTexture) addTex(x, (o.name || o.type) + '.u.' + k); }
      }
    });
    if (canyon.scene.environment) tex.delete(canyon.scene.environment);
    return { tex: [...tex.values()], geos: [...geos.values()], walls: [...walls.values()], lights: PARTS.has('shadow') ? lights : [] };
  }
  api.inventory = () => { if (!H) return 'no canyon'; const I = inventory(); return { tex: I.tex.map(e => [e.t.name || imgSize(e.t).join('x'), +e.mb.toFixed(2), e.by.join(' '), e.t.image?.constructor?.name || '']), geo: I.geos.map(e => [+e.mb.toFixed(2), e.by.slice(0, 2).join(' '), Object.keys(e.g.attributes).join(',') + (e.g.index ? '+i' : '')]), lights: I.lights.map(l => [l.name || l.type, l.shadow.mapSize.x]), skipped: skipped ? [...skipped.values()] : [], texMB: +I.tex.reduce((s, e) => s + e.mb, 0).toFixed(1), geoMB: +I.geos.reduce((s, e) => s + e.mb, 0).toFixed(1), wallsMB: +I.walls.reduce((s, e) => s + e.mb, 0).toFixed(1) }; };

  /* ---------- release (idle slices) / restore (one slice per frame) ---------- */
  function release() {
    if (!H || S.phase !== 'idle') return false;
    const I = inventory();
    items = { tex: I.tex, geos: I.geos, walls: I.walls, lights: I.lights.map(l => ({ l, size: l.shadow.mapSize.x })), t0: now() };
    queue = [];
    queue.push(['warm-', null]);   /* the throw-away draw's first use (its program was compiled in parallel at setup) */
    if (I.walls.length) queue.push(['atlas-', null]);
    for (const e of I.tex) queue.push(['tex-', e]);
    for (const e of I.geos) queue.push(['geo-', e]);
    for (const e of items.lights) queue.push(['sh-', e]);
    S.phase = 'releasing'; S.cycles++; S.held = 0; S.heldMB = 0; note('release', { n: queue.length });
    pump();
    return true;
  }
  function restore(why) {
    if (!H || (S.phase !== 'released' && S.phase !== 'releasing')) return false;
    /* only what was freed comes back: the walls' buffers, the atlas (its bake then runs in the page's frames while the rest comes),
       the other buffers, the pictures. The shadow: the page's next canyon draw bakes it (three re-creates a freed map). */
    queue = [];
    items.t1 = now(); S.phase = 'restoring'; note('restore', why || '');
    const freed = items.freed || [], geo = e => { for (const n in e.g.attributes) queue.push(['attr+', e, n]); if (e.g.index) queue.push(['index+', e]); };
    for (const [k, e] of freed) if (k === 'geo-' && e.walls) geo(e);
    for (const [k, e] of freed) if (k === 'atlas-') queue.push(['atlas+', e]);
    for (const [k, e] of freed) if (k === 'geo-' && !e.walls) geo(e);
    for (const [k, e] of freed) if (k === 'tex-') queue.push(['tex+', e]);
    items.shadows = freed.filter(([k]) => k === 'sh-').map(([, e]) => e);
    items.freed = [];
    pump();
    return true;
  }
  api.release = release; api.restore = restore;
  /* (QA) of what is freed right now, how much the page has already taken back by itself */
  api.check = () => { if (!items) return null; const P = H.renderer.properties, fr = items.freed || []; return { phase: S.phase, freed: fr.length, texBack: fr.filter(([k, e]) => k === 'tex-' && P.get(e.t).__webglInit).length, geoBack: fr.filter(([k, e]) => k === 'geo-' && (e.g._listeners?.dispose?.length || 0) > 0).length, shBack: fr.filter(([k, e]) => k === 'sh-' && e.l.shadow.map).length + (items.shadows || []).filter(e => e.l.shadow.map).length, shOut: (items.shadows || []).filter(e => !e.l.shadow.map).length }; };

  const SLICE_MB = +(Q.get('o7Eslice') || 2.5);
  const weight = ([k, e, n]) => k === 'tex+' ? e.mb : k === 'attr+' ? (attrArray(e.g.attributes[n])?.byteLength || 0) / 1048576 : k === 'index+' ? (e.g.index?.array?.byteLength || 0) / 1048576 : k === 'atlas+' ? 99 : .6;   /* (freeing: a few GL deletes per slice) */
  let pumping = false;
  /* releasing: in idle time when there is some (budget = what the browser says is left), otherwise every RIC_MS at most as a small task
     (BUSY_MS). Restoring: one slice per frame, as a task right after the page's frame (so it never lengthens the frame itself): BUSY_MS,
     URGENT_MS once the visitor has left the sea (the dive closing, the view from above), so it is done before the stroke back into the
     canyon. Each slice: at least one job, more while within its time and SLICE_MB of uploads (2x when urgent). */
  const RIC_MS = 100, BUSY_MS = 4, CLOSING_MS = 6, URGENT_MS = 12;
  const urgent = () => S.phase === 'restoring' && (html.dataset.flow2After || 'off') !== 'in';
  const ric = window.requestIdleCallback ? cb => requestIdleCallback(cb, { timeout: RIC_MS }) : cb => setTimeout(() => cb(null), 16);
  const afterFrame = cb => requestAnimationFrame(ts => setTimeout(() => cb({ frameStart: ts }), 0));
  function pump() {
    if (pumping) return;
    const next = () => { pumping = true; (S.phase === 'releasing' ? ric : afterFrame)(run); };
    const run = deadline => {
      pumping = false;
      if (!queue.length) { if (atlasBusy()) { next(); return; } finish(); return; }
      const t0 = now(), u = urgent(), rel = S.phase === 'releasing', idle = deadline && deadline.timeRemaining && !deadline.didTimeout ? deadline.timeRemaining() : 0;
      /* restoring: what is left of a 60 Hz frame after the page's own frame (rAF time stamp → now), at most 4 ms in the sea, 6 ms while the dive
         closes; at the view from above (the stroke back into the canyon is one scroll away) URGENT_MS flat. At least one job per slice. */
      const st = html.dataset.flow2After || 'off', room = deadline && deadline.frameStart ? 16 - (t0 - deadline.frameStart) : 16;
      const budget = rel ? Math.max(BUSY_MS, Math.min(12, idle - 1)) : st === 'off' ? URGENT_MS : Math.max(0, Math.min(u ? CLOSING_MS : BUSY_MS, room)), cap = SLICE_MB * (u ? 2 : 1);
      let w = 0;
      do { const j = queue.shift(); w += weight(j); step(j); } while (queue.length && now() - t0 < budget && w + weight(queue[0]) <= cap);
      S.sliceN = (S.sliceN || 0) + 1; if (u) S.urgentSlices = (S.urgentSlices || 0) + 1;
      if (queue.length || atlasBusy()) next(); else finish();
    };
    next();
  }
  const atlasBusy = () => { if (!S.atlasBaking) return false; const G = window.__FLOW2_TEX_GROUND__?.o7e; if (G && !G.parked && !G.ready && now() - S.atlasBaking < 15000) return true; S.atlasMs = Math.round(now() - S.atlasBaking); S.atlasBaking = 0; return false; };
  function finish() {
    if (S.phase === 'releasing') { S.phase = 'released'; S.releaseMs.push(Math.round(now() - items.t0)); note('released', { MB: +S.heldMB.toFixed(1) }); }
    else if (S.phase === 'restoring') { S.phase = 'idle'; S.restoreMs.push(Math.round(now() - items.t1)); S.held = 0; S.heldMB = 0; note('restored', { shadowsByThePage: (items.shadows || []).length }); checkAt = now() + 400; }
  }
  const label = ([k, e, n]) => !e ? k : k === 'tex+' || k === 'tex-' ? k + ' ' + (e.t.name || imgSize(e.t).join('x')) : k === 'attr+' ? k + ' ' + (e.by?.[0] || '') + '.' + n : k + ' ' + (e.by?.[0] || '');
  function step(job) {
    const t0 = now(); working = true;
    try { act(job); } catch (error) { S.error = String(error?.message || error); }
    finally { working = false; }
    const ms = now() - t0; S.slices++; if (ms > S.maxSliceMs) S.maxSliceMs = +ms.toFixed(2);
    const K = (S.kinds ||= {})[job[0]] ||= [0, 0, 0]; K[0]++; K[1] = Math.max(K[1], +ms.toFixed(2)); K[2] = +(K[2] + ms).toFixed(2);
    if (S.top.length < 6 || ms > S.top[S.top.length - 1][0]) { S.top.push([+ms.toFixed(1), label(job)]); S.top.sort((a, b) => b[0] - a[0]); S.top.length = Math.min(6, S.top.length); }
  }
  function freeShadow(sh) { if (sh.map) { sh.map.dispose(); sh.map = null; } sh.needsUpdate = true; }
  function act([k, e, n]) {
    if (k === 'tex-') { e.t.dispose(); (items.freed ||= []).push([k, e]); S.held++; S.heldMB += e.mb; S.freedMB += e.mb; return; }
    if (k === 'geo-') { e.g.dispose(); (items.freed ||= []).push([k, e]); S.held++; S.heldMB += e.mb; S.freedMB += e.mb; return; }
    if (k === 'sh-') { freeShadow(e.l.shadow); (items.freed ||= []).push([k, e]); const mb = e.size * e.size * 8 / 1048576; e.mb = mb; S.held++; S.heldMB += mb; S.freedMB += mb; return; }
    if (k === 'tex+') { H.renderer.initTexture(e.t); S.restoredMB += e.mb; return; }
    if (k === 'attr+' || k === 'index+') {
      /* a geometry of our own that SHARES the canyon's attribute objects: three keys the GL buffers by the attribute, so this draw
         uploads exactly the canyon's buffers; it is then emptied before its dispose, so only its own vertex-array state goes */
      const g = e.g, p = new H.THREE.BufferGeometry(); p.boundingSphere = SPH ||= new H.THREE.Sphere();   /* (three would compute one over the whole attribute for its sort) */
      if (k === 'attr+') { p.setAttribute('position', g.attributes[n]); p.setDrawRange(0, 3); }
      else { p.setAttribute('position', g.attributes.position); p.setIndex(g.index); p.setDrawRange(0, 3); S.restoredMB += e.mb; }
      draw(p); p.attributes = {}; p.index = null; p.dispose();
      return;
    }
    if (k === 'warm-') { draw(H.warmGeo); return; }
    if (k === 'atlas-') {   /* the walls atlas parked (flow2-tex-ground.js API.o7e): then, and only then, the walls' own buffers go too */
      const G = window.__FLOW2_TEX_GROUND__?.o7e, mb = G ? G.MB() : 0;
      if (!G || !G.park()) { note('atlas kept', G ? (G.busy ? 'baking' : 'not ready') : 'no hook'); return; }
      const e = { mb }; (items.freed ||= []).push([k, e]); S.held++; S.heldMB += mb; S.freedMB += mb;
      for (const w of items.walls) queue.unshift(['geo-', w]);
      return;
    }
    if (k === 'atlas+') { const G = window.__FLOW2_TEX_GROUND__?.o7e; if (G && G.unpark()) { S.atlasBaking = now(); S.restoredMB += e.mb; } return; }
  }
  function draw(geometry) {
    const { renderer } = H;
    proxyMesh.geometry = geometry;
    const prev = renderer.getRenderTarget(), auto = renderer.info.autoReset;
    try { renderer.info.autoReset = false; renderer.setRenderTarget(rt1); renderer.render(proxyScene, cam1); }
    finally { renderer.info.autoReset = auto; renderer.setRenderTarget(prev); proxyMesh.geometry = H.warmGeo; }
  }
  /* a draw of the canyon scene while something is out. In the sea (flow2-progressive.js's late stand-in draw): only counted (three takes
     back what it uses; resweep). Anywhere else it is the canyon coming back on screen (or the return trip's keep-warm draw): the restore
     starts if it has not, and the atlas is baked at once if it is not back, in this very draw (three uploads the rest itself) */
  function drawnWhile(camera) {
    S.drawnWhile = (S.drawnWhile || 0) + 1;
    if ((S.drawnWhile & (S.drawnWhile - 1)) === 0) note('drawn while ' + S.phase, { cam: camera && (camera.name || camera.type), canyonCam: camera === H.canyon.camera, after: html.dataset.flow2After || 'off', stack: String(new Error().stack).split(String.fromCharCode(10)).slice(3, 9).map(l => l.trim().split('/').pop().split('?')[0] + (l.match(/:\d+:\d+\)?$/) || [''])[0]).join(' < ') });
    if ((html.dataset.flow2After || 'off') === 'in') return;
    if (S.phase === 'released' || S.phase === 'releasing') restore('canyon drawn');
    const G = window.__FLOW2_TEX_GROUND__?.o7e;
    if (G && G.now && (G.parked || (S.atlasBaking && !G.ready))) {
      const t0 = now(); working = true;
      try { if (G.now()) { S.forced++; S.forcedMs.push(+(now() - t0).toFixed(1)); note('atlas baked in the draw', { ms: +(now() - t0).toFixed(1) }); queue = queue.filter(j => j[0] !== 'atlas+'); } }
      catch (error) { S.error = String(error?.message || error); } finally { working = false; }
    }
  }

  /* ---------- when ---------- */
  let inSince = 0, maxDepth = 0, checkAt = 0, sweepAt = 0;
  /* while the visitor goes on down: what a stray draw took back meanwhile (flow2-progressive.js's last stand-in draw on a late phone) is freed again */
  function resweep() {
    const P = H.renderer.properties; let n = 0;
    for (const [k, e] of items?.freed || []) {
      if (k === 'tex-' && P.get(e.t).__webglInit) { e.t.dispose(); n++; }
      else if (k === 'geo-' && (e.g._listeners?.dispose?.length || 0) > 0) { e.g.dispose(); n++; }
      else if (k === 'sh-' && e.l.shadow.map) { freeShadow(e.l.shadow); n++; }
    }
    if (n) { S.resweeps = (S.resweeps || 0) + n; note('resweep', n); }
  }
  function watch() {
    setInterval(() => {
      const st = html.dataset.flow2After || 'off';
      if (st !== 'in') { inSince = 0; if (S.phase === 'released' || S.phase === 'releasing') restore('left the sea (' + st + ')'); return; }
      const E = window.__RISE_END__, s = E && E.state; if (!s) return;
      const depth = +s.depth || 0;
      if (!inSince) { inSince = now(); maxDepth = depth; }
      if (S.phase === 'idle') {
        /* freed once the visitor has been in the sea a moment (not on a quick dip back) */
        maxDepth = Math.max(maxDepth, depth);
        if (now() - inSince > 1500 && now() > checkAt && depth >= maxDepth - 2) { maxDepth = depth; release(); }
      } else if (S.phase === 'released' || S.phase === 'releasing') {
        /* back as soon as the visitor turns back up, anywhere after the dive */
        if (depth > maxDepth) { maxDepth = depth; if (S.phase === 'released' && now() > sweepAt) { sweepAt = now() + 2000; resweep(); } }
        else if (depth < maxDepth - 24) restore('turned back up at ' + (s.part || '?'));
      }
    }, 120);
  }
})();
