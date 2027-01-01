/* 山谷:地形、天空、倒影、河、草、海鷗、外海,一次交給 engine.js(2026-12-29)。
   和首頁山道(index3.html)同一座、同一套光:材質直接算出「最後看到的顏色」,所以不用再調色,比 about.html 的地景省。
   大的資料(地形、貼圖、河、草)直接讀 index-v4/ 和 index3/,不另外放一份:看過首頁再進來就不用重新下載。 */
import * as THREE from "three";
import { U, sunAt, lowSun } from "./light.js";
import { gradeEstuary, highCloud } from "./look.js";
import { feed as strips } from "./feed.js";
import { createWorld } from "./world.js";
import { createSky } from "./sky.js";
import { createMirror, MIRROR } from "./mirror.js";
import { createRiver, DROP_U } from "./river.js";
import { createGrass } from "./grass.js";
import { createSea } from "./sea.js";
import { createGulls } from "./gulls.js";
export { U, MIRROR, DROP_U };

/* wait():每做完一小件讓一下(載入時很短、開始看了以後一格一件) */
export function createValley({ renderer, camera, base, tier, phone = false, still = false, wait, onLoad = () => { }, from = () => 0, shown = () => null, plan = () => null }) {
  const scene = new THREE.Scene(), slot = [], f = { p: 0, q: 0, dt: 0, time: 0, pose: null, stage: "canyon", rest: false, w: 1, h: 1, wet: false, explore: false, air: -1, from: 0, ease: false, words: 0 };
  /* early:檔案還在路上,著色器就先交給顯示卡在背景編(第一次來的人最花時間的就是這個);from:從哪裡開始看;shown:第一張 3D 畫面亮出來了 */
  const early = mesh => { try { renderer.compile(mesh, camera, scene); } catch { } }, blank = new THREE.BufferGeometry(); blank.setAttribute("position", new THREE.BufferAttribute(new Float32Array(9), 3));
  const ctx = { renderer, scene, camera, tier, phone, still, base, from, shown, plan, blank, early, calm: () => wait(), feed: t => strips(renderer, t, () => wait()) }, nap = ms => new Promise(r => setTimeout(r, ms));
  /* 更新的順序:倒影要排在地形、天空後面,其他的前面 */
  const ORDER = ["world", "sky", "mirror", "sea", "river", "gulls", "grass"], MAKE = { world: createWorld, sky: createSky, mirror: createMirror, sea: createSea, river: createRiver, gulls: createGulls, grass: createGrass }, V = {}; let loaded = 0;
  async function one(k) { if (V[k] || new URLSearchParams(location.search).get("skip")?.split(",").includes(k)) return V[k]; const m = await MAKE[k](ctx).catch(async e => { console.warn("山谷再試一次:", k, e.message); await nap(700); return MAKE[k](ctx); }); await Promise.race([m.ready, nap(30000)]); if (m.object && !m.object.parent) { await renderer.compileAsync(m.object, camera, scene).catch(() => { }); scene.add(m.object); } V[k] = m; slot[ORDER.indexOf(k)] = m; onLoad(++loaded / 5); return m; }
  /* 2026-12-29 五樣一起開始:檔案在 <head> 就先抓了,著色器一起交給顯示卡,不用一個等一個 */
  const ready = Promise.all(["world", "sky", "mirror", "river", "grass"].map(one));
  let lit = -1;
  function update(pose, p, { time, dt = 0, cut = false, rest = false, all = false, w, h }) {
    f.p = f.q = p; f.pose = pose; f.time = time; f.dt = dt; f.rest = rest; f.w = w; f.h = h; f.explore = all; f.stage = p < .37 ? "canyon" : "climb";
    const jump = cut || Math.abs(p - lit) > .04; sunAt(p, false, dt, jump); lit = p; f.ease = false; gradeEstuary(p); U.uTime.value = time; U.uCam.value.copy(camera.position);
    for (const m of slot) m?.update?.(f);
  }
  return { U, scene, parts: V, drop: DROP_U, mirror: MIRROR, cloud: highCloud, ready, later: one, update, low: lowSun, f };
}
