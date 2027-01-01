/* 文章內頁和手機版最新消息的背景：最新消息那一頁的同一片海、同一層雲（world.js），少了玻璃。
   一秒畫 30 格；往下讀到海已經沉下去、打開選單、切到別的分頁，就停住不畫。 */
import * as THREE from 'three';
import { createWorld } from './world.js';
export async function start(A) {
  const canvas = A.$('stage'), view = { w: 1, h: 1, dpr: 1, phone: false }, nap = ms => new Promise(r => setTimeout(r, ms));
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, depth: true, stencil: false, powerPreference: 'high-performance' }), gl = renderer.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'), gpu = x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : '';
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping; renderer.autoClear = false;
  const mid = /Intel|UHD|Iris|Microsoft Basic|SwiftShader|Mali|Adreno [1-6]/i.test(gpu), tier = A.tier || (mid ? 'mid' : 'high'); let ease = 1;
  const size = () => { view.w = canvas.clientWidth || innerWidth; view.h = canvas.clientHeight || innerHeight; view.phone = view.w <= 760; view.dpr = Math.min(devicePixelRatio || 1, A.dpr || 1.25, Math.sqrt((A.most || (mid ? 1.5e6 : 2.6e6)) / (view.w * view.h))) * ease; renderer.setPixelRatio(view.dpr); renderer.setSize(view.w, view.h, false); };
  const box = e => { const r = e.getBoundingClientRect(), y = scrollY; return [r.left, r.top + y, r.right, r.bottom + y]; };
  const fit = () => { size(); const a = box(A.words || A.$('hero').querySelector('.post-words')), b = box(A.picture || A.$('hero').querySelector('.post-pic')); world.resize(view, { left: Math.min(a[0], b[0]) - 20, right: Math.max(a[2], b[2]) + 10, top: Math.min(a[1], b[1]), bottom: Math.max(a[3], b[3]) }, [[...a, .9]]); fresh = 2; };
  let fresh = 2, last = 0, odd = 0, lost = false; size(); const world = await createWorld({ renderer, view, tier, still: A.reduced }); await Promise.race([world.ready, nap(8000)]); fit();
  const draw = dt => { world.tune.birds = Math.max(0, 1 - A.y / innerHeight * 1.7); /* 往下讀時海鷗先飛走，不會停在字的後面 */ world.step(dt, { mx: A.mouse, v: 0 }); world.render(null); };
  /* 先在看不見的時候畫幾格，量一次要多久；太慢就降一階解析度 */
  const px = new Uint8Array(4), time = () => { const t = performance.now(); draw(0); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t; };
  time(); await nap(60); let ms = 99; for (let i = 0; i < 3; i++) { ms = Math.min(ms, time()); await nap(24); } A.cost = +ms.toFixed(1); if (ms > 9) { ease = Math.max(.6, Math.sqrt(9 / ms)); fit(); draw(0); }
  const loop = t => {
    if (lost) return; const rest = !fresh && (A.y > innerHeight * .8 || A.menu || document.hidden); if (rest) { on = false; return; } requestAnimationFrame(loop);
    if (!fresh && (odd ^= 1) && t - last < 30) return; const dt = Math.min(.05, (t - last) / 1000); last = t; draw(dt); if (fresh) fresh--;
  };
  let on = true; A.wake = () => { if (!on && !lost) { on = true; last = performance.now(); requestAnimationFrame(loop); } }; document.addEventListener('visibilitychange', () => A.wake()); requestAnimationFrame(t => { last = t; loop(t); });
  let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { fit(); A.wake(); }, 160); }); canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; canvas.classList.remove('is-on'); A.$('water').classList.add('is-pic'); });
  addEventListener('pagehide', e => { if (!e.persisted) { lost = true; try { world.dispose(); } catch { } renderer.dispose(); renderer.forceContextLoss(); } });
  canvas.classList.add('is-on'); A.sea = { renderer, world, view, draw, get running() { return on; } };
}
