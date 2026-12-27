/* 地球：天空底色、同一個地球模型（earth-model.js）、城市的點。用我們自己的畫布，不另外開一張（2026-12-26） */
import * as THREE from "three";
import { clamp, mix, ss } from "../core/road.js";
import { GRADE } from "./clouds.js";
const OLD = new URL("../../versions/rise-smooth-20261215/", import.meta.url).href, RAD = Math.PI / 180, hex = h => new THREE.Color().setStyle(h, THREE.LinearSRGBColorSpace), TURN = -24, SWAY = 1.8, PERIOD = 48;
const CITY = [["TAIPEI", 25.03, 121.56, "HQ"], ["HONG KONG", 22.32, 114.17], ["SHANGHAI", 31.23, 121.47], ["TOKYO", 35.68, 139.65], ["SEOUL", 37.57, 126.98], ["SINGAPORE", 1.35, 103.82], ["SYDNEY", -33.87, 151.21]];
const SKY = `varying vec2 v; uniform vec3 uGlobe; uniform float uAspect;
${GRADE}
void main(){ float g=length((v-uGlobe.xy)*vec2(uAspect,1.))-uGlobe.z; vec3 c=grade(mix(vec3(.205,.345,.475),vec3(.040,.105,.185),pow(smoothstep(-.02,.86,g),.55))); c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.; gl_FragColor=vec4(c,1.); }`;

export function createEarth({ renderer, pins: host, tier, phone, still }) {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .05, 20), ball = new THREE.Group(), blank = new THREE.DataTexture(new Uint8Array([30, 30, 30, 255]), 1, 1); blank.needsUpdate = true; scene.add(ball);
  const su = { uGlobe: { value: new THREE.Vector3(.5, -1, 1) }, uAspect: { value: 1 } }, sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: "varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,1.,1.); }", fragmentShader: SKY, uniforms: su, depthTest: false, depthWrite: false })); sky.frustumCulled = false; sky.renderOrder = -1; scene.add(sky);
  const u = { uClouds: { value: blank }, uSun: { value: new THREE.Vector3(-.55, .62, .56).normalize() }, uTime: { value: 0 }, uSunEnergy: { value: 1 }, uDim: { value: 0 }, uCloudAmount: { value: .78 }, uScrim: { value: .34 }, uRes: { value: new THREE.Vector2(1, 1) }, uGrade: { value: new THREE.Vector4(0, .93, .015, 0) }, uOcean: { value: hex("#284f72") }, uOceanHi: { value: hex("#5f92ba") }, uLand: { value: hex("#739fbe") }, uLandHi: { value: hex("#b1d2e8") }, uIce: { value: hex("#e4edf5") }, uCloud: { value: hex("#e4edf5") }, uRim: { value: hex("#c5e3f5") } };
  let W = 1, H = 1, model = null, job = null, last = 0, beat = 0; const turn = { x: 1, v: 0 }, sway = { x: 0, v: 0 }, G = { R: 0, cx: 0, cy: 0, lon: 0, lat: 0 }, a = new THREE.Vector3, b = new THREE.Vector3;
  /* 模型和貼圖：一樣一樣來，中間讓一讓，不會卡住正在看的畫面 */
  const load = (calm, feed) => job ||= (async () => { for (const n of ["earth-geo.bin", "tex/earth-color-2048.webp", "tex/earth-gen-eastasia-2048.webp", "tex/earth-gen-eastasia-h-2048.webp"]) fetch(OLD + "prototypes/rise-end/earth/" + n + "?v=g9-relief01-w84", { priority: "low" }).then(r => r.blob()).catch(() => { });   /* 檔案先抓下來放著（網址和 earth-model.js 一樣）；放進顯示卡才等手停 */
    const img = await fetch(OLD + "images/world/clouds-2k.jpg").then(r => r.blob()).then(f => createImageBitmap(f, { imageOrientation: "flipY", colorSpaceConversion: "none", premultiplyAlpha: "none" })), c = new THREE.Texture(img); c.flipY = false; c.format = THREE.RedFormat; c.internalFormat = "R8"; c.colorSpace = THREE.NoColorSpace; c.wrapS = THREE.RepeatWrapping; c.wrapT = THREE.MirroredRepeatWrapping; c.minFilter = THREE.LinearMipmapLinearFilter; c.anisotropy = 4; c.needsUpdate = true; await feed(c); u.uClouds.value = c; await calm();
    const m = await (await import("./earth-model.js")).createEarthModel({ THREE, renderer, uniforms: u, quality: phone ? "phone" : tier === "low" ? "low" : "high" }); if (!m) throw new Error("地球模型沒有來"); for (const x of Object.values(m.info.uniforms)) if (x.value?.isTexture) await feed(x.value); await calm(); await m.compile(renderer, cam); model = m; ball.add(m.object); })().catch(e => { console.warn("地球：", e); job = null; });
  /* 城市的點 */
  const pins = CITY.map(([name, lat, lon, hq]) => { const el = document.createElement("div"); el.className = "en-pin" + (hq ? " is-home" : ""); el.innerHTML = hq ? `<i></i><span>${name} <small>${hq}</small><br><small class="at">25.03° N · 121.56° E</small></span>` : `<i></i><span>${name}</span>`; host.append(el); const c = Math.cos(lat * RAD); return { el, hq, dir: new THREE.Vector3(c * Math.cos(lon * RAD), Math.sin(lat * RAD), -c * Math.sin(lon * RAD)), o: 0, x: -9, y: -9 }; });
  const pull = (s, goal, w, dt) => { const e = Math.exp(-w * dt), d = s.x - goal, j = (s.v + w * d) * dt; s.x = goal + (d + j) * e; s.v = (s.v - w * j) * e; };
  /* 停著時的位置：y 是頁面往下捲了多少，往下捲地球慢慢轉過去 */
  function rest(y) { const up = W < H, g = clamp((y + .2 * H) / (1.7 * H), 0, 3), base = Math.sqrt(Math.min(W, H * 1.8) * H);   /* 又寬又矮的視窗照高度算，台灣才不會被推到畫面上緣外 */ G.R = base * (up ? 1.25 : 1.15); G.cx = W * (up ? .7 : .79); G.cy = H * (up ? 1.22 : 1.37); G.lon = 138 - 34 * g; G.lat = 2 - 5 * ss(0, 1, g); if (up && W <= 760) { G.cy = Math.max(.445 * H, 372) + G.R; G.lat -= 4 + 5 * clamp((740 - H) / 100); } }
  const S = e => e * e * e * (10 - 15 * e + 6 * e * e);
  return {
    load, get ready() { return !!model; }, scene, cam, u,
    resize(w, h) { W = w; H = h; cam.aspect = w / h; su.uAspect.value = w / h; },
    below() { turn.x = 1; turn.v = sway.x = sway.v = beat = 0; },
    get calm() { return Math.abs(turn.x * TURN) < .005 && Math.abs(sway.x) < .005; },
    /* t：2→3 那一段走了多少（cut 之後才看得到）；y：頁面；words：字進來多少 */
    update({ t, cut, y, time, show, box }) { const now = performance.now(), dt = clamp((now - last) / 1000, 0, .1), up = W < H; last = now; rest(y); const flying = t < 1, r = flying ? clamp((S(t) - S(cut)) / (1 - S(cut))) : 1, close = flying ? 0 : 1 - ss(0, .45 * H, y);
      pull(turn, flying ? 1 - ss(.1, 1, t) : 0, 3.6, dt); beat = close > 0 && !still ? (beat + dt) % PERIOD : 0; pull(sway, close > 0 ? close * SWAY * (.5 - .5 * Math.cos(2 * Math.PI * beat / PERIOD)) : 0, 2, dt);
      G.R *= mix(up ? 1.28 : 1.3043, 1, r); G.cx = mix(W * (up ? .66 : .74), G.cx, r); G.cy = mix(H * (up ? 1.42 : 1.56), G.cy, r); G.lon += TURN * turn.x + sway.x; G.lat += -3 * turn.x;
      ball.rotation.set(G.lat * RAD, -Math.PI / 2 - G.lon * RAD, 0, "XYZ"); const d = Math.max(1.06, 1 / Math.sin(Math.atan(2 * G.R / H * Math.tan(15 * RAD)))); cam.position.set(0, 0, d); cam.lookAt(0, 0, 0); cam.setViewOffset(W, H, W / 2 - G.cx, H / 2 - G.cy, W, H); cam.updateMatrixWorld(); ball.updateMatrixWorld();
      su.uGlobe.value.set(G.cx / W, 1 - G.cy / H, G.R / H); u.uTime.value = time; renderer.getDrawingBufferSize(u.uRes.value);
      const edge = up ? [10, 74, 100, 84] : [24, 140, 90, 70]; for (const p of pins) { let o = 0, x = p.x, z = p.y; if (show > 0) { a.copy(p.dir).applyQuaternion(ball.quaternion); const f = a.dot(b.copy(cam.position).sub(a).normalize()); if (f > 0) { b.copy(a).project(cam); x = (b.x * .5 + .5) * W; z = (-b.y * .5 + .5) * H; o = show * ss(.04, .22, f) * ss(0, 40, x - edge[0]) * ss(0, 40, W - edge[1] - x) * ss(0, 30, z - edge[2]) * ss(0, 30, H - edge[3] - z); if (o && box) o *= ss(0, 26, Math.max(box[0] - x - (p.hq ? 200 : 110), x - 8 - box[2], box[1] - z - 14, z - 14 - box[3])); } }
        if (o < .01) o = 0; if (Math.abs(o - p.o) > .004 || o > 0 && Math.abs(x - p.x) + Math.abs(z - p.y) > .15) { p.el.style.opacity = o.toFixed(3); if (o) p.el.style.transform = `translate3d(${x.toFixed(1)}px,${z.toFixed(1)}px,0)`; p.o = o; p.x = x; p.y = z; } } },
    hide() { for (const p of pins) if (p.o) { p.el.style.opacity = "0"; p.o = 0; } },
    draw() { renderer.render(scene, cam); }
  };
}
