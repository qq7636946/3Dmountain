/* index-v5-live-card 自己的一份（2026-12-28），原本是 index-v4/end/earth.js。改了三件事：
   1. 邊緣的光：天空那一側有一圈亮光往外散，陸地靠近邊緣泛白；2. 一層雲殼，會慢慢飄，標題底下自動變薄；3. 轉得多一點、慢一點。
   要調就改下面的 LOOK。 */
/* 地球：天空底色、同一個地球模型（earth-model.js）、城市的點。用我們自己的畫布，不另外開一張（2026-12-26） */
import * as THREE from "three";
import { clamp, mix, ss } from "../index-v4/core/road.js";
import { GRADE } from "../index-v4/end/clouds.js";
const OLD = new URL("../versions/rise-smooth-20261215/", import.meta.url).href, RAD = Math.PI / 180, hex = h => new THREE.Color().setStyle(h, THREE.LinearSRGBColorSpace), TURN = -32, SWAY = 5, PERIOD = 76, SETTLE = 1.45;   /* 進場轉幾度、停下來以後慢慢擺幾度（幾秒一趟）、多快停下來 */
export const LOOK = { cloud: .86, shadow: .30, at: [.402, -.030], drift: .0004, air: .70, glow: .95, wide: .62, title: .62 };   /* 雲多濃、雲影、一開始的位置、飄多快、靠邊泛白、邊緣亮光、往外散的光、標題底下雲變薄幾成 */
const CITY = [["TAIPEI", 25.03, 121.56, "HQ"], ["HONG KONG", 22.32, 114.17], ["SHANGHAI", 31.23, 121.47], ["TOKYO", 35.68, 139.65], ["SEOUL", 37.57, 126.98], ["SINGAPORE", 1.35, 103.82], ["SYDNEY", -33.87, 151.21]];
const SKY = `varying vec2 v; uniform vec3 uGlobe; uniform vec2 uGlow; uniform float uAspect;
${GRADE}
void main(){ vec2 d=(v-uGlobe.xy)*vec2(uAspect,1.); float g=length(d)-uGlobe.z; vec3 c=grade(mix(vec3(.205,.345,.475),vec3(.040,.105,.185),pow(smoothstep(-.02,.86,g),.55)));
  /* 太陽在左上：亮光貼著邊緣，往外慢慢散掉 */
  float h=max(g,0.), s=clamp(.5+.5*dot(normalize(d),vec2(-.66,.751)),0.,1.); s=pow(s,5.);
  vec3 l=vec3(.88,.955,1.)*(exp(-h/.011)*.62+exp(-h/.042)*.38)*uGlow.x*s+vec3(.52,.74,.95)*(exp(-h/.095)*.60+exp(-h/.30)*.40)*uGlow.y*s; c=1.-(1.-c)*(1.-min(l,1.));
  c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.; gl_FragColor=vec4(c,1.); }`;
/* 雲殼：同一張全球雲圖決定哪裡有雲，雲層那張圖補近看的細節；雲影落在地上，向陽的一邊亮 */
const SHELL_V = `varying vec2 vUv; varying vec3 vN, vP; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*position); gl_Position=projectionMatrix*viewMatrix*w; }`;
const SHELL_F = `uniform sampler2D uClouds, uDeck; uniform vec3 uSun; uniform vec4 uBox, uK; uniform vec2 uRes; uniform float uTime, uDrift, uTitle; uniform vec2 uOff; varying vec2 vUv; varying vec3 vN, vP;
${GRADE}
void main(){ vec3 N=normalize(vN), V=normalize(cameraPosition-vP); float f=max(dot(N,V),0.), sun=dot(N,uSun), day=smoothstep(-.25,.55,sun);
  vec2 q=vUv+uOff+vec2(uTime*uDrift,0.); vec3 m=texture2D(uDeck,vUv*vec2(6.,5.6)+vec2(uTime*uDrift*7.,0.)).rgb; vec2 w=(vec2(m.b,m.r)-.5)*vec2(.0045,.0065);
  float a=texture2D(uClouds,q+w).r, wide=textureLod(uClouds,q*vec2(1.,1.)+vec2(.31,.07),4.2).r, lee=textureLod(uClouds,q+w+vec2(-.0042,.0052),1.5).r;
  float d=smoothstep(.12,1.06,a*.82+wide*.34+(m.r-.5)*.56-.08), veil=smoothstep(.18,.85,wide)*(.35+.65*m.r)*.30; d=clamp(d+veil*(1.-d),0.,1.);
  float edge=smoothstep(.075,.20,f), pole=1.-smoothstep(.86,.94,vUv.y);
  vec2 s=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y), e=max(max(uBox.xy-s,s-uBox.zw),0.)/uRes.y; float calm=uTitle*(1.-smoothstep(0.,.17,length(e)));
  float A=d*uK.x*edge*pole*(1.-calm), lit=clamp(1.-(lee-a)*.55,.62,1.12)*mix(.52,1.,day)*mix(.90,1.06,m.g); vec3 c=mix(vec3(.54,.67,.80),vec3(.935,.975,1.),clamp(lit,0.,1.))*mix(.80,1.,day);
  float sh=smoothstep(.25,.95,lee)*uK.y*edge*pole*(1.-calm)*(1.-A);
  float air=pow(1.-f,2.6)*uK.z*day*smoothstep(.0,.10,f);
  vec3 o=c*A; float O=A+sh*(1.-A); o=mix(o,vec3(.80,.905,.985),air); O=O+air*(1.-O); gl_FragColor=vec4(grade(o),O); }`;

export function createEarth({ renderer, pins: host, tier, phone, still }) {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .05, 20), ball = new THREE.Group(), blank = new THREE.DataTexture(new Uint8Array([30, 30, 30, 255]), 1, 1); blank.needsUpdate = true; scene.add(ball);
  const su = { uGlobe: { value: new THREE.Vector3(.5, -1, 1) }, uAspect: { value: 1 }, uGlow: { value: new THREE.Vector2(LOOK.glow, LOOK.wide) } }, sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: "varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,1.,1.); }", fragmentShader: SKY, uniforms: su, depthTest: false, depthWrite: false })); sky.frustumCulled = false; sky.renderOrder = -1; scene.add(sky);
  const u = { uClouds: { value: blank }, uSun: { value: new THREE.Vector3(-.55, .62, .56).normalize() }, uTime: { value: 0 }, uSunEnergy: { value: 1 }, uDim: { value: 0 }, uCloudAmount: { value: .78 }, uScrim: { value: .34 }, uRes: { value: new THREE.Vector2(1, 1) }, uGrade: { value: new THREE.Vector4(0, .93, .015, 0) }, uOcean: { value: hex("#284f72") }, uOceanHi: { value: hex("#5f92ba") }, uLand: { value: hex("#739fbe") }, uLandHi: { value: hex("#b1d2e8") }, uIce: { value: hex("#e4edf5") }, uCloud: { value: hex("#e4edf5") }, uRim: { value: hex("#c5e3f5") } };
  const hu = { uClouds: u.uClouds, uDeck: { value: blank }, uSun: u.uSun, uTime: { value: 0 }, uRes: u.uRes, uBox: { value: new THREE.Vector4(-9e3, -9e3, -9e3, -9e3) }, uK: { value: new THREE.Vector4(LOOK.cloud, LOOK.shadow, LOOK.air, 0) }, uDrift: { value: LOOK.drift }, uOff: { value: new THREE.Vector2(...LOOK.at) }, uTitle: { value: 0 } };
  /* 雲殼的經緯和地球模型一樣（見 earth-model.js）：u 0–1 是西經 180 到東經 180 */
  const shell = (() => { const X = 96, Y = 56, p = [], t = [], ix = []; for (let j = 0; j <= Y; j++) for (let i = 0; i <= X; i++) { const lon = (i / X * 2 - 1) * Math.PI, lat = (j / Y - .5) * Math.PI, c = Math.cos(lat), r = 1.004; p.push(c * Math.cos(lon) * r, Math.sin(lat) * r, -c * Math.sin(lon) * r); t.push(i / X, j / Y); if (i < X && j < Y) { const a = j * (X + 1) + i, b = a + X + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(t, 2)); g.setIndex(ix); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: SHELL_V, fragmentShader: SHELL_F, uniforms: hu, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); m.renderOrder = 2; m.frustumCulled = false; m.name = "雲殼"; ball.add(m); return m; })();
  let W = 1, H = 1, model = null, job = null, last = 0, beat = 0; const turn = { x: 1, v: 0 }, sway = { x: 0, v: 0 }, G = { R: 0, cx: 0, cy: 0, lon: 0, lat: 0 }, a = new THREE.Vector3, b = new THREE.Vector3;
  /* 模型和貼圖：一樣一樣來，中間讓一讓，不會卡住正在看的畫面 */
  const load = (calm, feed) => job ||= (async () => { for (const n of ["earth-geo.bin", "tex/earth-color-2048.webp", "tex/earth-gen-eastasia-2048.webp", "tex/earth-gen-eastasia-h-2048.webp"]) fetch(OLD + "prototypes/rise-end/earth/" + n + "?v=g9-relief01-w84", { priority: "low" }).then(r => r.blob()).catch(() => { });   /* 檔案先抓下來放著（網址和 earth-model.js 一樣）；放進顯示卡才等手停 */
    const img = await fetch(OLD + "images/world/clouds-2k.jpg").then(r => r.blob()).then(f => createImageBitmap(f, { imageOrientation: "flipY", colorSpaceConversion: "none", premultiplyAlpha: "none" })), c = new THREE.Texture(img); c.flipY = false; c.format = THREE.RedFormat; c.internalFormat = "R8"; c.colorSpace = THREE.NoColorSpace; c.wrapS = THREE.RepeatWrapping; c.wrapT = THREE.MirroredRepeatWrapping; c.minFilter = THREE.LinearMipmapLinearFilter; c.anisotropy = 4; c.needsUpdate = true; await feed(c); u.uClouds.value = c; await calm();
    const m = await (await import("../index-v4/end/earth-model.js")).createEarthModel({ THREE, renderer, uniforms: u, quality: phone ? "phone" : tier === "low" ? "low" : "high" }); if (!m) throw new Error("地球模型沒有來"); for (const x of Object.values(m.info.uniforms)) if (x.value?.isTexture) await feed(x.value); await calm(); await m.compile(renderer, cam); model = m; ball.add(m.object); })().catch(e => { console.warn("地球：", e); job = null; });
  /* 城市的點 */
  const pins = CITY.map(([name, lat, lon, hq]) => { const el = document.createElement("div"); el.className = "en-pin" + (hq ? " is-home" : ""); el.innerHTML = hq ? `<i></i><span>${name} <small>${hq}</small><br><small class="at">25.03° N · 121.56° E</small></span>` : `<i></i><span>${name}</span>`; host.append(el); const c = Math.cos(lat * RAD); return { el, hq, dir: new THREE.Vector3(c * Math.cos(lon * RAD), Math.sin(lat * RAD), -c * Math.sin(lon * RAD)), o: 0, x: -9, y: -9 }; });
  const pull = (s, goal, w, dt) => { const e = Math.exp(-w * dt), d = s.x - goal, j = (s.v + w * d) * dt; s.x = goal + (d + j) * e; s.v = (s.v - w * j) * e; };
  /* 停著時的位置：y 是頁面往下捲了多少，往下捲地球慢慢轉過去 */
  function rest(y) { const up = W < H, g = clamp((y + .2 * H) / (1.7 * H), 0, 3), base = Math.sqrt(Math.min(W, H * 1.8) * H);   /* 又寬又矮的視窗照高度算，台灣才不會被推到畫面上緣外 */ G.R = base * (up ? 1.25 : 1.15); G.cx = W * (up ? .7 : .79); G.cy = H * (up ? 1.22 : 1.37); G.lon = 138 - 40 * g; G.lat = 2 - 5 * ss(0, 1, g); if (up && W <= 760) { G.cy = Math.max(.445 * H, 372) + G.R; G.lat -= 4 + 5 * clamp((740 - H) / 100); } }
  const S = e => e * e * e * (10 - 15 * e + 6 * e * e);
  return {
    load, get ready() { return !!model; }, scene, cam, u, shell, sky, look: LOOK, deck(t) { if (t) hu.uDeck.value = t; },
    resize(w, h) { W = w; H = h; cam.aspect = w / h; su.uAspect.value = w / h; },
    below() { turn.x = 1; turn.v = sway.x = sway.v = beat = hu.uTime.value = 0; },
    get calm() { return Math.abs(turn.x * TURN) < .005 && Math.abs(sway.x) < .005; },
    /* t：2→3 那一段走了多少（cut 之後才看得到）；y：頁面；words：字進來多少 */
    update({ t, cut, y, time, show, box }) { const now = performance.now(), dt = clamp((now - last) / 1000, 0, .1), up = W < H; last = now; rest(y); const flying = t < 1, r = flying ? clamp((S(t) - S(cut)) / (1 - S(cut))) : 1, close = flying ? 0 : 1 - ss(0, .45 * H, y);
      pull(turn, flying ? 1 - ss(.1, 1, t) : 0, flying ? 3.6 : SETTLE, dt); beat = close > 0 && !still ? (beat + dt) % PERIOD : 0; pull(sway, close > 0 ? close * SWAY * (.5 - .5 * Math.cos(2 * Math.PI * beat / PERIOD)) : 0, 2, dt);
      G.R *= mix(up ? 1.28 : 1.3043, 1, r); G.cx = mix(W * (up ? .66 : .74), G.cx, r); G.cy = mix(H * (up ? 1.42 : 1.56), G.cy, r); G.lon += TURN * turn.x + sway.x; G.lat += -3 * turn.x;
      ball.rotation.set(G.lat * RAD, -Math.PI / 2 - G.lon * RAD, 0, "XYZ"); const d = Math.max(1.06, 1 / Math.sin(Math.atan(2 * G.R / H * Math.tan(15 * RAD)))); cam.position.set(0, 0, d); cam.lookAt(0, 0, 0); cam.setViewOffset(W, H, W / 2 - G.cx, H / 2 - G.cy, W, H); cam.updateMatrixWorld(); ball.updateMatrixWorld();
      su.uGlobe.value.set(G.cx / W, 1 - G.cy / H, G.R / H); u.uTime.value = time; renderer.getDrawingBufferSize(u.uRes.value); { const k = u.uRes.value.y / H; if (box) hu.uBox.value.set(box[0] * k, box[1] * k, box[2] * k, box[3] * k); hu.uTitle.value = box ? LOOK.title * show : 0; if (!still) hu.uTime.value += dt; }
      const edge = up ? [10, 74, 100, 84] : [24, 140, 90, 70]; for (const p of pins) { let o = 0, x = p.x, z = p.y; if (show > 0) { a.copy(p.dir).applyQuaternion(ball.quaternion); const f = a.dot(b.copy(cam.position).sub(a).normalize()); if (f > 0) { b.copy(a).project(cam); x = (b.x * .5 + .5) * W; z = (-b.y * .5 + .5) * H; o = show * ss(.04, .22, f) * ss(0, 40, x - edge[0]) * ss(0, 40, W - edge[1] - x) * ss(0, 30, z - edge[2]) * ss(0, 30, H - edge[3] - z); if (o && box) o *= ss(0, 26, Math.max(box[0] - x - (p.hq ? 200 : 110), x - 8 - box[2], box[1] - z - 14, z - 14 - box[3])); } }
        if (o < .01) o = 0; if (Math.abs(o - p.o) > .004 || o > 0 && Math.abs(x - p.x) + Math.abs(z - p.y) > .15) { p.el.style.opacity = o.toFixed(3); if (o) p.el.style.transform = `translate3d(${x.toFixed(1)}px,${z.toFixed(1)}px,0)`; p.o = o; p.x = x; p.y = z; } } },
    hide() { for (const p of pins) if (p.o) { p.el.style.opacity = "0"; p.o = 0; } },
    draw() { renderer.render(scene, cam); }
  };
}
