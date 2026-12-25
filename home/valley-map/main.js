/* 山谷地圖・主程式（2026-12-24）
   把各部分接起來：stage.js 畫山谷（地形、河裡的光）、flight.js 決定鏡頭、marks.js 地上的名字、ui.js 畫面上的介面。
   位置只有一個：全景，或四個地方之一。點圓點、點下面的圓鈕、滾輪、左右鍵、手指滑動、自動巡覽，都是同一個 go()。 */
import * as THREE from 'three';
import { SITES } from './data.js';
import { createStage } from './stage.js';
import { createFlight } from './flight.js';
import { createMarks } from './marks.js';
import { createUI } from './ui.js';
import { createWaterEdge } from './water.js';

const Q = new URLSearchParams(location.search), root = document.documentElement;
const less = matchMedia('(prefers-reduced-motion: reduce)').matches, SKIP = less || Q.get('skip') === '1' || SITES.some(s => s.id === Q.get('place'));
const T = {
  tour: 6.8,          /* 巡覽：每一站停多久（秒）*/
  wheel: 46,          /* 滾多少算一步 */
  quiet: 150,         /* 滾輪的慣性停了多久才接受下一步（毫秒）*/
  head: .52,          /* 圓點離地多高 */
  enter: 1.05         /* 水面打開要幾秒 */
};
const ids = SITES.map(s => s.id), clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const S = { id: null, ready: false, phase: 'wait',               /* wait 還沒開始 → open 開場的鏡頭在升 → on */
   tour: false, tourK: 0, seconds: 0, since: 0, shown: false };
let stage, flight, marks, water = null;

const ui = createUI({
  go: id => { stopTour(); go(id); },
  next: () => { stopTour(); step(1); },
  prev: () => { stopTour(); step(-1); },
  centre: () => { if (S.id) flight.go(S.id, { again: true, seconds: .9 }); },
  hover: id => { marks?.setHover(id); stage?.hover?.(id ? ids.indexOf(id) : -1); },
  tour: (on, k) => { on ? startTour(k) : stopTour(); }
});

function go(id, opt = {}) {
  if (!S.ready) return;
  id = ids.includes(id) ? id : null;
  if (S.phase !== 'on') { S.phase = 'on'; show(); if (id === null) { flight.go(null, { again: true, seconds: 1.5 }); return; } }   /* 開場還沒升完就點了：直接過去 */
  if (id === S.id) return;
  const from = S.id, order = ids.indexOf(id) - ids.indexOf(from), dir = id === null || from === null ? 1 : order > 0 ? 1 : -1;
  S.id = id; S.since = 0;
  const seconds = S.seconds = flight.go(id, opt); fresh = 8;
  stage.select?.(id ? ids.indexOf(id) : -1); if (seconds) stage.river?.run?.(ids.indexOf(from), id ? ids.indexOf(id) : -1, Math.max(1.7, seconds * 1.05));   /* 一道光沿著河先到 */
  marks.setStop(id, { from, seconds }); ui.setStop(id, { from, seconds, dir, cut: !seconds });
  root.dataset.place = id || 'home';
}
function step(d) { const i = ids.indexOf(S.id); if (i < 0) return go(d > 0 ? ids[0] : null); const n = i + d; go(n < 0 || n >= ids.length ? null : ids[n]); }
function show() { if (S.shown) return; S.shown = true; ui.show(true); marks.show(true); }

/* ---------- 巡覽：四個地方輪一遍，最後回到全景 ---------- */
function startTour(k = 0) { if (!S.ready) return; S.tour = true; S.tourK = k; marks.setTour?.(true); ui.setTour(true, k); if (!S.id) go(ids[0]); }
function stopTour() { if (!S.tour) return; S.tour = false; S.tourK = 0; marks.setTour?.(false); ui.setTour(false, 0); }
function tour(dt) {
  if (!S.tour || flight.state.moving) return; S.tourK += dt / T.tour; ui.setTour(true, Math.min(1, S.tourK));
  if (S.tourK >= 1) { S.tourK = 0; if (S.id === ids[ids.length - 1]) { stopTour(); go(null); } else step(1); }
}

/* ---------- 滾輪、鍵盤、手指、拖曳 ---------- */
const canvas = document.getElementById('land'), W = { sum: 0, last: 0, lock: 0 };
addEventListener('wheel', e => {
  if (e.ctrlKey || e.target.closest?.('[data-scroll]')) return; const now = performance.now(), d = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
  if (now - W.last > T.quiet) { W.sum = 0; if (now > W.lock) W.busy = false; } W.last = now; if (W.busy || !S.ready) return; W.sum += d;
  if (Math.abs(W.sum) >= T.wheel) { const dir = Math.sign(W.sum); W.sum = 0; W.busy = true; W.lock = now + 420; stopTour(); step(dir); }
}, { passive: true });
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented || e.target.closest?.('input,textarea')) return;
  const k = e.key, d = k === 'ArrowRight' || k === 'ArrowDown' || k === 'PageDown' ? 1 : k === 'ArrowLeft' || k === 'ArrowUp' || k === 'PageUp' ? -1 : 0;
  if (d) { e.preventDefault(); stopTour(); step(d); } else if (k === 'Escape') { stopTour(); go(null); } else if (k >= '1' && k <= '4') { stopTour(); go(ids[+k - 1]); }
});
const D = { on: false, id: 0, x: 0, y: 0, far: 0, t: 0, touch: false, dx: 0, dy: 0 };
canvas.addEventListener('pointerdown', e => { if (e.button) return; Object.assign(D, { on: true, id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, far: 0, t: performance.now(), touch: e.pointerType === 'touch' }); canvas.setPointerCapture?.(e.pointerId); });
canvas.addEventListener('pointermove', e => { if (!D.on || e.pointerId !== D.id) return; const dx = e.clientX - D.x, dy = e.clientY - D.y; D.x = e.clientX; D.y = e.clientY; D.far += Math.abs(dx) + Math.abs(dy); if (!D.touch && D.far > 5 && S.phase === 'on') { flight.dragBy(dx, dy); root.toggleAttribute('data-drag', true); } });
const up = e => { if (!D.on || e.pointerId !== D.id) return; D.on = false; root.removeAttribute('data-drag'); const dx = e.clientX - D.sx, dy = e.clientY - D.sy, quick = performance.now() - D.t < 600;
  if (D.touch && quick && Math.max(Math.abs(dx), Math.abs(dy)) > 42) { stopTour(); step(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : -1) : (dy < 0 ? 1 : -1)); }
  else if (D.far < 6 && e.type === 'pointerup' && S.id) { stopTour(); go(null); } };
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);

/* ---------- 每一格 ---------- */
const head = new THREE.Vector3(), foot = new THREE.Vector3(); let last = 0, fresh = 8;
function pins() {
  const cam = stage.atlas.camera, w = innerWidth, h = innerHeight;
  for (const s of SITES) { const a = stage.atlas.anchors[s.i]; foot.set(a.x, .105, a.z).project(cam); head.set(a.x, .105 + T.head, a.z).project(cam);
    ui.place(s.id, (head.x * .5 + .5) * w, (.5 - head.y * .5) * h, (foot.x * .5 + .5) * w, (.5 - foot.y * .5) * h, foot.z < 1 && Math.abs(foot.x) < 1.25 && Math.abs(foot.y) < 1.3, flight.state.k); }
}
function frame(now) {
  requestAnimationFrame(frame); if (document.hidden) { last = now; return; }
  const moving = flight.state.moving || S.phase !== 'on' || fresh > 0;
  if (stage.due && !stage.due(now, moving)) return;
  const dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now;
  flight.update(dt); tour(dt);
  if (S.phase === 'open') { if (flight.state.progress > .56) show(); if (!flight.state.moving) S.phase = 'on'; }
  marks.update(dt, { moving, k: flight.state.k }); stage.render(dt, { moving });
  if (moving || fresh > 0) { pins(); if (!flight.state.moving) fresh--; else fresh = 8; }
}
addEventListener('resize', () => { if (!flight) return; stage.resize(); flight.refit(); fresh = 8; });

/* ---------- 開場：水面打開，同時鏡頭從河面升上來 ---------- */
function open() {
  if (S.phase === 'wait') { S.phase = 'open'; flight.go(null); } if (!water) return; const t0 = performance.now();
  const go = now => { const t = clamp((now - t0) / 1000 / T.enter, 0, 1); water.enter(t); if (t < 1) return requestAnimationFrame(go); setTimeout(() => { water.dispose(); water = null; delete root.dataset.water; }, 700); };
  requestAnimationFrame(go);
}

/* 卡片第一次出現時不能頓：字（中文字型是一小包一小包下載的）、圖、圖層，都趁載入畫面還蓋著的時候先準備好 */
async function warm() {
  const words = [...new Set(document.getElementById('ui').textContent.replace(/\s/g, ''))].join(''), sheets = [...document.querySelectorAll('link[rel=stylesheet][href*="fonts.googleapis"]')];
  const wait = ms => new Promise(r => setTimeout(r, ms)), once = l => l.media === 'all' ? 0 : new Promise(r => { l.addEventListener('load', r, { once: true }); l.addEventListener('error', r, { once: true }); });
  await Promise.race([wait(2600), (async () => { await Promise.all(sheets.map(once)); await Promise.all([
    ...['400', '500'].map(w => document.fonts.load(w + ' 16px "Noto Sans TC"', words)), ...['300', '400', '500'].map(w => document.fonts.load(w + ' 16px "DM Sans"', words)),
    ...[...document.querySelectorAll('#ui img')].map(i => i.decode().catch(() => {}))]); })().catch(() => {})]);
  root.dataset.warm = 'on'; for (let i = 0; i < 4; i++) await Promise.race([new Promise(requestAnimationFrame), wait(80)]); delete root.dataset.warm;
}

/* ---------- 開始 ---------- */
(async () => {
  try {
    /* 開場：載入時整片是水底（首頁第一幕），好了以後從中間打開一個圓，露出山谷 */
    const warmed = warm();
    if (!SKIP) { water = createWaterEdge({ host: document.body, entryPicture: 'valley-map/pictures/water.webp', zIndex: 5 }); water.enter(0); root.dataset.water = 'on'; }
    stage = await createStage({ canvas, reducedMotion: less, onStep: (k, t) => ui.setLoad(k * .94, t) });
    flight = createFlight({ stage, reducedMotion: less }); marks = createMarks({ THREE, stage, reducedMotion: less });
    window.__MAP__ = { stage, flight, marks, ui, go, S, T, startTour, stopTour };
    const place = Q.get('place'), skip = SKIP;
    /* 載入畫面還蓋著的時候，先把會看到的三種角度各畫一次，開始之後就不會第一次才編譯 */
    for (const v of [ids[0], null, 'open']) { flight.go(v, { cut: true }); flight.update(0); marks.update(0, { moving: true, k: flight.state.k }); stage.render(0, { moving: true }); await new Promise(requestAnimationFrame); }
    if (skip) { flight.go(null, { cut: true }); S.phase = 'on'; }
    await warmed;
    S.ready = true; ui.setLoad(1, ''); last = performance.now(); requestAnimationFrame(frame); ui.setReady();
    if (skip) { show(); if (ids.includes(place)) go(place, { cut: true }); } else { await new Promise(r => setTimeout(r, 220)); open(); }
    root.dataset.map = 'on';
  } catch (error) { console.error(error); window.mapMiss?.(error); }
})();
