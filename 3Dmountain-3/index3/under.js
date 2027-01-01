/* index-v5-live-card 自己的一份（2026-12-27）：和 index-v4/start/under.js 一樣，只有手機第一幕的玻璃 LOGO 換成融進水裡的新材質（glass-ring.js） */
/* 水下 → 破水（2026-12-25）
   水下整組沿用首頁第一幕：同一個場景、同一張圖、同一組光束和氣泡字（versions/…/drop-gorge、bubble-hero），這裡只是把它接到河谷。
   往下捲一格：從水下 14 公尺升到水面，水線掃過畫面，直接停在河面上；往上捲回頭就沉回去。中途反方向會掉頭。
   高度 y 用首頁的公尺：水面 0、水下是負的、出水後停在 AIR。河谷的比例小一些，乘上 k 就是河谷座標。 */
import * as THREE from "three";
import { fullscreen } from "../index-v4/start/fullscreen.js";
const V = new URL("../versions/rise-smooth-20261215/", import.meta.url).href, P = V + "prototypes/", html = document.documentElement;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const DEEP = -14, AIR = 2.47;

/* 首頁那組模組會看這些開關，和首頁開一樣的 */
const FLAGS = { "data-opt1211c": "", "data-u12": "", "data-u14": "", "data-h13": "", "data-home12": "", "data-ridge-detail": "", "data-flow2-tex": "", "data-rise-studio-pbr": "", "data-rise-ui": "", "data-rise-published": "", "data-rise-mark": "word", "data-rise-word-scale": "1.1", "data-rise-phone-word-lite": "" };

export async function createUnder(o) {
  /* 大平板和很窄的視窗用的也是桌機這一版的水下。首頁那組模組看到觸控就換成手機的光紋（空的水裡會浮出一根一根的）、把氣泡字放大到壓住左邊的進度條，所以載入的這段時間先回答它「不是手機」 */
  const ask = window.matchMedia, back = () => { window.matchMedia = ask; }; if (!o.phone) window.matchMedia = q => ask.call(window, /pointer: ?coarse/.test(q) ? "not all" : q);
  try { return await build(o, back); } finally { back(); }
}
/* late：頁面已經打開了才在背景補載（按上一頁回來、?part= 進來）。做的過程全部藏著，不會蓋到畫面 */
async function build({ tier = "high", phone = false, copy = null, dropAt = null, calm = null, late = false, opened = null }, loaded) {
  for (const k in FLAGS) if (!html.hasAttribute(k)) html.setAttribute(k, FLAGS[k]); window.__RISE_OCEAN__ = true;
  const canvas = Object.assign(document.createElement("canvas"), { id: "under" }); canvas.setAttribute("aria-hidden", "true"); canvas.style.cssText = "position:fixed;left:0;top:0;width:100%;height:100%;z-index:1;pointer-events:none;visibility:hidden"; document.getElementById("land").after(canvas);
  const getWord = () => import(P + "rise/rise-bubble-logo.js?v=18-centre-w11").catch(e => (console.warn("氣泡字沒有載入：", e.message), null));
  const light = new URLSearchParams(location.search).get("act1") !== "0" ? import(phone ? "../index-v4/start/breath.js" : "../index-v4/start/pulse.js") : null; light?.catch(() => { });      /* 第一幕的光：電腦 pulse.js，手機 breath.js（不多畫任何小圖） */
  const glassMod = phone ? import("./glass-ring.js?v=blend-2") : null; glassMod?.catch(() => { });      /* 手機：氣泡字太小，換成首頁手機第一幕那顆圓形玻璃 LOGO（同一個模組） */
  const [mod, optic, shot, word, ocean, lens] = await Promise.all([import(P + "drop-gorge/dg-scene.js?v=51-async-start-r13-h13b-w1-u12"), import(P + "rise/waterline.js?v=15-bubble-anchor-r13"), import(P + "rise/opening-shot.js?v=1"), phone ? null : getWord(), import(P + "drop-gorge/ocean/dg-ocean.js?v=19-sea2-r13"), import(P + "drop-gorge/lens-splash.js")]);
  const half = (full, min) => Math.max(min || 512, Math.round(full * .5)), scale = () => phone ? Math.min(devicePixelRatio || 1, 1.5) * .8 : Math.min(devicePixelRatio || 1, 1) * (tier === "high" ? .8 : .68);   /* 手機螢幕點很密，太省會糊 */
  let logo = null; const opening = { pitch: shot.openingShot.pitch, sun: new THREE.Vector3().fromArray(shot.openingShot.sun) };
  const scene = mod.createGorge({ canvas, tune: { depth: 18 }, phone: false, riseWaterline: true, pictureOnly: phone, seaVideo: V + "images/opt2d/sea-h13.webp", dpr: scale(), oceanSurface: "./ocean-surface-n-512.webp", mono: "RL Mono", parallelPrepare: true, warmDrop: !!dropAt,
    texTier: { tier: "medium", scale: .5, size: half, url: (b, full, ext, min) => (/^https?:/.test(b) ? "" : V) + b + "-" + half(full, min) + "." + (ext || "webp"), pick: m => m && (m.medium || m.high) || null }, onUnderwaterFrame: (s, light) => { logo?.update(s, light); held(s); pulse?.frame(s); } }); opened?.();   /* 畫布開好了：介面的預演可以開始，不用等水下的圖和著色器（2026-12-30）*/
  /* 第一幕的光跟著同一道浪走。?act1=0＝原來的光 */
  let pulse = null; if (light) try { const o = { tier, phone, reduced: matchMedia("(prefers-reduced-motion: reduce)").matches }; pulse = phone ? (await light).createBreath(scene, ocean, o) : (await light).createPulse(scene, ocean, o); } catch (e) { console.warn("第一幕用原來的光：", e.message); }
  /* 水線還沒掃過水滴以前，水下那一顆先留著；掃過去的地方露出河谷裡的那一顆，兩顆剛好在同一個位置，中間不會空一格 */
  const hold = new THREE.Vector3(), holdAt = [0, 0, 0]; function held(s) { const y = s.camY, r = dropAt && y > -.95 && y < .4 ? dropAt(hold) : 0; if (!r) { if (phone) s.drop.opacity = 0; return; }   /* 手機：出了水線這一段就關掉。載入時預演過水面，不關的話那一顆會一直留在 LOGO 後面，每格還多畫一次（2027-01-01） */ holdAt[0] = hold.x; holdAt[1] = hold.y; holdAt[2] = hold.z; s.dropAt = holdAt; s.drop.worldRadius = r; s.drop.opacity = (1 - ss(.12, .4, y)) * (phone ? ss(-.95, -.62, y) : 1); s.drop.glow = .035; s.drop.halo = 0; }
  await Promise.all([scene.load(), pulse && Promise.race([pulse.load().catch(e => { console.warn("第一幕的遠近沒有載入：", e.message); }), new Promise(ok => setTimeout(ok, 4000))])]); loaded();
  let beam = null, beam0 = 0; scene.scene?.traverse(m => { const u = m.material?.uniforms?.uRiseRayStrength; if (u && !beam) { beam = u; beam0 = u.value; } });   /* 快到水面時光束收掉：抬頭看水面時它會變成水裡一截沒有頭的光 */
  const args = { camY: DEEP, camX: 0, surf: 1.14, surfY: 0, ceil: 1, glow: 1, deep: 0, time: 0, live: true, descent: true, drop: { r: .135, opacity: 0 }, waterline: { sun: opening.sun, sunColor: new THREE.Color(.871, .863, .839), fov: 62, advance: optic.advanceAtHeight(DEEP) } };
  const spell = word => { if (word) try { logo = word.createRiseBubbleLogo({ gorge: scene, sun: opening.sun, copy: { querySelectorAll: () => copy ? [copy] : [] }, redraw() { }, station: { y: DEEP, z: -optic.advanceAtHeight(DEEP), pitch: optic.underwaterPitch(-DEEP) }, sampleDrop: out => dropAt ? dropAt(out) : 0 }); } catch (e) { console.warn("氣泡字沒有做成：", e.message); } }; spell(word);
  scene.fitWaterEdges(shot.openingShot.edges);
  pulse?.letters(); await pulse?.warm();
  await scene.warm({ ...args, surf: 2, deep: .25, live: false, pitch: optic.underwaterPitch(-DEEP) });

  /* 高度曲線：先算好「升到某個高度花多少時間」。靠近水面那一段慢一點，水線掃過畫面約 .7 秒（首頁同一條） */
  const N = 256, H = new Float32Array(N + 1), W = new Float32Array(N + 1); for (let i = 0; i <= N; i++) H[i] = mix(DEEP, AIR, i / N); for (let i = 1; i <= N; i++) { const h = (H[i] + H[i - 1]) / 2; W[i] = W[i - 1] + 1 + 9 * Math.exp(-(((h + .25) / 1.9) ** 2)) + 2.2 * ss(1.2, AIR, h); } for (let i = 1; i <= N; i++) W[i] /= W[N];
  const heightAt = t => { let lo = 0, hi = N; while (hi - lo > 1) { const m = lo + hi >> 1; W[m] < t ? lo = m : hi = m; } return mix(H[lo], H[hi], (t - W[lo]) / Math.max(1e-9, W[hi] - W[lo])); };
  const ease = t => t * t * t * (t * (t * 6 - 15) + 10), UP = 1.72, DOWN = 1.5;
  const S = { t: 0, to: 0, v: 0, y: DEEP, clock: 0, boost: 1, sample: optic.sampleWaterline(DEEP), splashAt: -99, on: true, parked: false, drawn: 0 }; let was = DEEP, parkT = 0;

  /* 水線上那一層薄薄的水：在河谷的畫面最後加一道，只有水線在畫面裡的時候才跑 */
  const film = fullscreen(`precision highp float; in vec2 v; out vec4 C; uniform sampler2D s, tWave; uniform mat3 uView; uniform vec4 uLens; uniform vec3 uFilm; uniform float uBeads;
#define texture2D texture
${ocean.waterlineGLSL}
${lens.lensSplashGLSL}
void main(){ vec3 vr=vec3((2.*v-1.+uLens.zw)*uLens.xy,-1.), ray=normalize(uView*vr); float line=waterPortDistance(uFilm.x,ray,uView[1],uLens.y,length(vr),uFilm.y), aspect=uLens.x/uLens.y, under=max(-line,0.), lip=exp(-abs(line)*110.)*uFilm.z, film=exp(-abs(line)*26.)*uFilm.z, x=v.x*aspect;
  vec2 bend=vec2(.0024*sin(x*23.+uFilm.y*1.3),-.033+.006*sin(x*10.-uFilm.y))*film; vec3 c=texture(s,clamp(v+bend,.001,.999)).rgb;
  if(film>.002){ float w=texture(tWave,vec2(x*1.8+uFilm.y*.011,.19/(.075+under))).b; vec2 r=v+vec2((w-.5)*.024,.018+1.72*under+w*.012); vec3 bank=texture(s,clamp(r,.001,.999)).rgb; c=mix(c,bank*vec3(.69,.85,.95),smoothstep(-.014,.014,-line)*film); c+=vec3(.64,.83,.95)*lip*(.12+.25*smoothstep(.43,.67,w)*exp(-max(line,0.)*700.)); }
  if(uBeads>.001&&line>-.012){ vec4 b=vec4(0.); addLensSplash(b,s,v,aspect); float dry=smoothstep(-.012,.008,line); c=c*(1.-b.a*dry)+b.rgb*dry; } C=vec4(c,1.); }`,
    { s: { value: null }, tWave: { value: null }, uView: { value: new THREE.Matrix3() }, uLens: { value: new THREE.Vector4() }, uFilm: { value: new THREE.Vector3() }, uBeads: { value: 0 }, uDrops: { value: lens.lensDrops.map(() => new THREE.Vector4()) }, uRun: { value: lens.lensDrops.map(() => 0) } });

  const api = { S, canvas, scene, pulse, film, wave: () => wave(), k: 1, ring: () => ring.logo, get y() { return S.y; }, get dry() { return S.t >= 1 && S.to >= 1; }, get covered() { return S.sample.fullyUnder && S.y < -2.2; }, get moving() { return S.t !== S.to; },
    /* dir 1 上升、-1 下沉；同方向再捲一格會快一點。系統設定「減少動態」的人不飛，直接換（和章節一樣） */
    push(dir) { const to = dir > 0 ? 1 : 0; if (to === S.to && api.moving) { S.boost = Math.min(1.4, S.boost + .14); return; } S.to = to; S.boost = 1; if (!to) wake(); },
    set(t) { S.t = S.to = clamp(t); S.v = 0; if (S.t < 1) wake(); move(0); },
    step(dt, live = true) { S.clock += dt; if (api.moving && !live) { S.t = S.to; S.v = 0; } else if (api.moving) { const dir = Math.sign(S.to - S.t), want = dir * S.boost / (dir > 0 ? UP : DOWN); S.v += (want - S.v) * (1 - Math.exp(-dt * 16)); S.t = clamp(S.t + S.v * dt); if ((S.to - S.t) * dir <= 1e-5) { S.t = S.to; S.v = 0; } } move(dt); if (!S.on) return; draw(live); if (api.dry) rest(); },
    /* 河谷的鏡頭跟著同一個高度走 */
    camera(p) { const h = S.y, q = S.sample, b = Math.max(0, .18 - Math.abs(h - .95)), d = Math.max(h, .95) + b * b / .72, go = optic.advanceAtHeight(h) * api.k; p.x += Math.sin(p.yaw) * go; p.z -= Math.cos(p.yaw) * go; p.y = d * api.k; base = p.pitch; baseFov = p.fov; p.pitch += (optic.underwaterPitch(-h) - p.pitch) * q.ceilingLook; p.fov *= 1 - .14 * ss(.9, 3.4, -h); return p; },
    /* 水線那一道：回傳 false 就不用跑 */
    lay(cam, time) { const q = S.sample, u = film.u, age = S.clock - S.splashAt, sp = age >= 0 && age < 1.05 ? 1 - ss(.64, 1.05, age) : 0; u.uBeads.value = sp * (1 - ss(1.08, 2.2, S.y)); if (!(S.on && (q.proximity > 1e-4 || u.uBeads.value > .001))) return false; const c = Math.cos(cam.rotX), n = Math.sin(cam.rotX), e = cam.projectionMatrix.elements; u.uView.value.set(1, 0, 0, 0, c, -n, 0, n, c); u.uLens.value.set(1 / e[0], 1 / e[5], e[8], e[9]); u.uFilm.value.set(S.y, S.clock, q.proximity);
      if (u.uBeads.value > .001) lens.lensDrops.forEach(([x, y, r], i) => { const t = Math.max(0, age - i % 6 * .014), g = (.045 + 1.8 * r) * t * t; u.uDrops.value[i].set(x, y - g, phone ? r * .62 : r, u.uBeads.value * ss(0, .052, t)); u.uRun.value[i] = g; }); u.tWave.value = wave(); return true; },
    resize() { scene.setSize(innerWidth, innerHeight, scale()); } };
  let base = 0, baseFov = 50, waveTex = null; const wave = () => waveTex ||= (() => { const t = new THREE.TextureLoader().load(P + "drop-gorge/ocean/ocean-surface-n-512.webp?v=6"); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })(); wave();
  /* 手機的玻璃 LOGO：自己一小塊透明畫布，折射的是剛畫好的這一片水。鏡頭往上升，它就往下沉、淡掉；看不到就不畫 */
  const ring = { logo: null, on: false, shown: false, at: "" };
  const cast = async () => { const m = await glassMod; move(0); draw(true); const pic = document.createElement("canvas"); pic.width = Math.min(768, canvas.width); pic.height = Math.round(pic.width * canvas.height / canvas.width); pic.getContext("2d").drawImage(canvas, 0, 0, pic.width, pic.height); if (late) canvas.style.visibility = "hidden"; Object.assign(pic, { naturalWidth: pic.width, naturalHeight: pic.height, complete: true });
    ring.logo = await m.createPhoneLogo({ parent: canvas.parentNode, picture: pic, reduced: matchMedia("(prefers-reduced-motion: reduce)").matches, before: canvas.nextSibling }); ring.logo.canvas.style.visibility = ring.logo.back.style.visibility = "hidden"; };
  function glass() { const l = ring.logo; if (!l) return; const m = clamp((S.y - DEEP) / 9.5), on = S.on && m < .3; if (on !== ring.on) { ring.on = on; on ? l.wake(!ring.shown) : l.sleep(); ring.shown ||= on; l.canvas.style.visibility = l.back.style.visibility = on ? "visible" : "hidden"; }
    /* 玻璃裡的光和水面那道長浪一起亮 */ if (on && pulse?.U?.uPM) l.setWave(clamp(pulse.U.uPM.value / (pulse.look.mid || .3) + .4));
    const at = `translate3d(0,${(m * 105).toFixed(2)}vh,0) scale(${(1 - m * .2).toFixed(4)})`; if (on && at !== ring.at) { ring.at = at; l.canvas.style.transform = l.back.style.transform = at; const seen = 1 - ss(.08, .28, m); l.canvas.style.opacity = seen.toFixed(3); l.keep(seen); } }
  function wake() { clearTimeout(parkT); if (S.parked) { S.parked = false; scene.wake?.(); } S.on = true; }
  function rest() { if (!S.on) return; S.on = false; canvas.style.visibility = "hidden"; if (glassMod) glass(); clearTimeout(parkT); parkT = setTimeout(async () => { await calm?.(); if (!S.on && !S.parked) { S.parked = true; scene.park?.(); } }, 1200);   /* 還顯示卡記憶體會頓一下：等手停下來才做 */ }
  function move(dt) { S.y = heightAt(ease(S.t)); S.sample = optic.sampleWaterline(S.y); const down = dt ? (was - S.y) / dt : 0; if (was < -.43 && S.y >= -.43 || was > .72 && S.y <= .72) S.splashAt = S.clock; if (down > .38 && S.sample.proximity > .45 && S.clock - S.burstAt > 1.5) { S.burstAt = S.clock; S.burst = ss(.38, 2, down); } was = S.y; } S.burstAt = -99; S.burst = 0;
  function draw(live) { const y = S.y, q = S.sample, o = q.oceanOpacity; if (o > 1e-4) { const m = 1 - ss(4, 10.5, -y), fov = baseFov * (1 - .14 * ss(.9, 3.4, -y)), w = args.waterline; const fl = pulse && live ? pulse.float(ss(-9, -13.6, y)) : null; args.camY = y + (fl ? fl.y : 0); args.camX = fl ? fl.x : 0; if (beam) beam.value = beam0 * ss(6.4, 11.5, -y); args.pitch = base + (optic.underwaterPitch(-y) - base) * q.ceilingLook; args.surf = 1.14 + Math.max(0, -y - 2.8) * .08; args.ceil = .92 + .08 * ss(2.1, 5, -y); args.deep = .275 * ss(0, 14, -y); args.time = S.clock; args.live = live; w.fov = 62 + (fov - 62) * m; w.shallow = m; w.advance = optic.advanceAtHeight(y); w.spray = S.burst * (1 - ss(.15, 1.1, S.clock - S.burstAt)); w.shiftY = 0; scene.render(args); S.drawn++; }
    const opacity=o.toFixed(4), visible=o>1e-4?"visible":"hidden";
    if(canvas.style.opacity!==opacity && +canvas.style.opacity!==+opacity) canvas.style.opacity=opacity;
    if(canvas.style.visibility!==visible) canvas.style.visibility=visible;
    if(glassMod) glass(); }
  move(0); if (glassMod) await Promise.race([cast().catch(async e => { console.warn("玻璃 LOGO 沒有做成，改用氣泡字：", e.message); spell(await getWord()); }), new Promise(ok => setTimeout(ok, late ? 9000 : 1400))]); return api;
}
