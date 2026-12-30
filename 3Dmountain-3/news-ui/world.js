/* news · 背景（2026-12-29）：首頁走到 LATEST NEWS 的那一幕。海是首頁那片海（sea.js），雲是首頁那層雲（clouds.js），都是活的。
   從首頁按「查看最新消息」過來，看到的是同一片水。這裡只決定：鏡頭停在哪、兩座島放哪、雲留出哪一塊。
   回傳 { ready, render(目標), resize, step, ring, tune, dispose } */
import * as THREE from 'three';
import { createSea3 } from './sea.js';
import { plan as road } from './plan.js';
import { createClouds } from './clouds.js';

export const TUNE = { sun: .62, sunR: .46, vig: .50, exp: .86, birds: 1, isles: 1, cloud: 1, drift: .010, push: .014 };
/* 島：左下、右上，讓開左邊高、右邊低的兩片玻璃。x、y 是畫面的比例，edge＝哪一邊貼著畫面外 */
const ISLES = { wide: [{ n: 'g', x: .105, y: .80, edge: 't', k: .92 }, { n: 'a', x: .845, y: .205, edge: 'b', k: .62 }], tall: [{ n: 'g', x: .10, y: .86, edge: 't', k: .7 }, { n: 'h', x: 1.0, y: .15, edge: 'b', k: .6 }] };

export async function createWorld({ renderer, view, tier, still }) {
  let pan = 0, wide = 1.6; const T = TUNE;
  const plan = (w, h) => { const P = road(w, h), a = w / h; wide = a; return { ...P, isles: T.isles ? (a < .9 ? ISLES.tall : ISLES.wide).map(o => ({ ...o, x: P.un(o.x * a, o.y, 0) })) : [], pan: () => pan }; };
  const sea = await createSea3({ renderer, tier, phone: view.phone, still, plan }), clouds = createClouds({ renderer, still, phone: view.phone });
  let t = 0, dt0 = 0, boxes = [], cloudy = false; clouds.load.then(() => { cloudy = true; }).catch(e => console.warn('雲沒有載到', e)); sea.head(-9, 0);
  const api = {
    tune: T, sea, clouds, ready: Promise.all([sea.loaded.then(() => sea.warm()), clouds.load.catch(() => { })]),
    /* keep＝中間那片、大標、按鈕佔的地方：雲讓開，海也靜一點 */
    resize(v, keep, calm) { sea.size(v.w, v.h); if (keep) clouds.fit(v.w, v.h, keep); boxes = calm || boxes; sea.calm(boxes); },
    ring(x = .5, y = .52) { if (sea.ready) sea.shock(x * wide + pan, y); },               /* 換一則：水面一圈很靜的浪 */
    step(dt, s) { t += still ? 0 : dt; dt0 += dt; const go = s.mx * T.drift + Math.max(-1, Math.min(1, s.v / 3)) * T.push + Math.sin(t * .05) * .012; pan += (go - pan) * (1 - Math.exp(-dt * 2.2)); },
    render(target) {
      const D = sea.dial; D.birds = T.birds; D.vig = T.vig; D.exp = T.exp; D.run = D.dots = 0; renderer.setRenderTarget(target); sea.update(dt0, { way: 0, news: 0, time: t }); dt0 = 0; sea.parts.run.visible = false;
      sea.U.uPool.value.set(.5, .55, T.sunR, T.sun); if (!sea.draw({ open: 1 })) { renderer.setClearColor(0x16324c, 1); renderer.clear(true, false, false); }
      if (cloudy && clouds.set(2, 0, t) > .002) { clouds.mesh.material.uniforms.uCover.value *= T.cloud; clouds.draw(); }
    },
    dispose() { sea.dispose(); }
  };
  return api;
}
