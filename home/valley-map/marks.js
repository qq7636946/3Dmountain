/* 山谷地圖・地上的名字和環（2026-12-24）
   一 名字：標題那一句的五個詞平躺在空地上，像印在地圖上的地名。同一個方向、不跟著坡彎；打開一個地方時跟著淡掉。
   二 環：鏡頭到了一個地方，標記的腳邊打開一圈，之後只留很淡的一圈，不再動。
   最多兩次繪製；高度只在排版時讀（stage.ground.heightAt），每一格只改幾個數字。
   數值都在 TUNE，畫面上用 window.__MAP__.marks.tune 調；改了位置或大小要呼叫 marks.layout()。 */
import { NAMES, SITES } from './data.js';

const TUNE = {
  names: { on: 1, ink: .78, shade: .42, near: {}, wipe: 1, stagger: .14, out: .35, bias: .05, lift: .012, colour: [.90, .955, .975],
    /* wide＝橫的畫面、tall＝直的手機。azimuth＝全景的鏡頭方位；turn＝整組名字和畫面水平差幾度；stretch＝往遠處拉長多少（俯角壓扁的，拉回來一些）；track＝字和字的距離；weight＝粗細
       near＝在某個地方要留住的名字和強度，例如 { public: { enterprise: .3 } }；沒寫的在地方畫面都淡掉
       at：x、z＝世界座標（中英文一起的中心）；size＝一個字身有多大（世界單位）；gain＝在模糊帶裡的字亮一點 */
    wide: { azimuth: 320.3, turn: 9, stretch: 1.75, track: .36, weight: 300, at: { knowledge: { x: -.96, z: -4.1, size: .205 }, technology: { x: 2.54, z: -3.2, size: .212 }, enterprise: { x: 3.68, z: -.28, size: .203 }, talent: { x: 1.2, z: 2, size: .2 }, capital: { x: -3.62, z: -1.61, size: .184 } } },
    tall: { azimuth: 264, turn: 11, stretch: 1.32, track: .22, weight: 400, at: { knowledge: { x: 6.98, z: -1.62, size: .225, gain: 1.2 }, technology: { x: 1.6, z: 2.12, size: .205 }, enterprise: { x: -.88, z: 1.47, size: .188 }, talent: { x: 3.24, z: -.32, size: .21 }, capital: { x: -.42, z: -2.16, size: .22 } } } },
  ring: { on: 1, size: .27, lift: .022, open: 1.2, arrive: .84, power: .7, rest: .24, hover: .24, width: .0038, colour: [.74, .94, 1] }
};

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/* ---------- 著色器 ---------- */
/* 深度往鏡頭拉近一點點：地面的小起伏不會切到字和環，前面真的有山、有樹才會擋住 */
const PUT = `void put(vec3 p,float bias){gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    vec4 c=projectionMatrix*viewMatrix*vec4(p+normalize(cameraPosition-p)*bias,1.);gl_Position.z=c.z/c.w*gl_Position.w;}`;
const NAME_VS = `attribute vec3 aT;uniform float uShow[5],uKeep[5],uBias;varying vec2 vUv;varying float vT,vP,vG,vK;
  ${PUT}
  void main(){vUv=uv;vT=aT.x;vG=aT.z;vK=uKeep[int(aT.y+.5)];vP=uShow[int(aT.y+.5)];put(position,uBias);}`;
const NAME_FS = `uniform sampler2D tNames;uniform float uInk,uShade;uniform vec3 uCol;varying vec2 vUv;varying float vT,vP,vG,vK;
  void main(){float w=smoothstep(0.,.4,vP*1.4-vT)*vK;if(w<=0.)discard;             /* 從左到右慢慢印出來 */
    vec2 t=texture2D(tNames,vUv,-.4).rg*w;float a=min(t.x*uInk*vG,1.),s=t.y*uShade;if(a+s<.003)discard;
    gl_FragColor=vec4(uCol*a,1.-(1.-a)*(1.-s));}`;
const RING_VS = `attribute vec4 aD;uniform vec2 uRing[4];uniform float uBias;varying vec2 vD,vG;varying float vF;     /* aD：離中心多遠 x、z、第幾個地方、這裡要淡多少 */
  ${PUT}
  void main(){vD=aD.xy;vF=aD.w;vG=uRing[int(aD.z+.5)];if(vG.y<=.001){gl_Position=vec4(2.,2.,2.,1.);return;}put(position,uBias);}`;
const RING_FS = `uniform float uWidth;uniform vec3 uCol;varying vec2 vD,vG;varying float vF;
  void main(){float r=length(vD),px=length(vec2(dFdx(r),dFdy(r))),w=max(uWidth,px*.75),d=(r-vG.x)/w;                    /* 太遠時線不小於一個像素，改成淡一點 */
    float l=exp(-d*d)*min(1.,uWidth/w+.3),in0=r<vG.x?exp((r-vG.x)*17.)*.13:0.,a=(l+in0)*vG.y*vF;if(a<.002)discard;
    gl_FragColor=vec4(uCol*a,a*.4);}`;

export function createMarks({ THREE, stage, reducedMotion = false } = {}) {
  const { atlas, renderer } = stage, tune = structuredClone(TUNE), ground = stage.ground || {}, LEVEL = ground.level ?? .105;
  const high = (x, z) => { const h = ground.heightAt ? ground.heightAt(x, z) : 0; return LEVEL + (h > 0 ? h : 0); };                  /* 地面的高度；水裡算水面 */
  const root = new THREE.Group(); root.name = 'Valley map marks'; root.matrixAutoUpdate = false; atlas.scene.add(root);
  const look = { transparent: true, depthTest: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
  const mesh = (mat, order, name) => { const m = new THREE.Mesh(new THREE.BufferGeometry(), mat); m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = order; m.name = name; root.add(m); return m; };
  const geometry = (m, list, index) => { const g = new THREE.BufferGeometry(); for (const [name, data, n] of list) g.setAttribute(name, new THREE.Float32BufferAttribute(data, n)); g.setIndex(index); m.geometry.dispose(); m.geometry = g; };

  /* ---------- 名字 ---------- */
  const N = NAMES.length, sheet = { w: 1024, row: 200, em: 92, pad: 30, tall: null, box: [] }, show = new Float32Array(5), hold = new Float32Array(5).fill(1);
  const nameU = { uShow: { value: show }, uKeep: { value: hold }, uInk: { value: 0 }, uShade: { value: 0 }, uBias: { value: .05 }, uCol: { value: new THREE.Vector3() }, tNames: { value: null } };
  const names = mesh(new THREE.ShaderMaterial({ uniforms: nameU, vertexShader: NAME_VS, fragmentShader: NAME_FS, ...look }), 59, 'Names on the land');
  const upright = () => innerWidth < innerHeight * .85;                    /* 和 flight.js 同一個分界 */

  /* 五個名字畫在一張圖上：紅＝字，綠＝字底下很淡的暗影 */
  function draw(tall) {
    const cv = document.createElement('canvas'), A = sheet, { weight, track: gap } = tall ? tune.names.tall : tune.names.wide; cv.width = A.w; cv.height = 1024; const c = cv.getContext('2d');
    c.fillStyle = '#000'; c.fillRect(0, 0, cv.width, cv.height); c.globalCompositeOperation = 'lighter'; c.textBaseline = 'alphabetic';
    const line = (text, font, track) => { c.font = font; const at = []; let x = 0; for (let i = 0; i < text.length; i++) { if (i) x += track + c.measureText(text[i - 1] + text[i]).width - c.measureText(text[i - 1]).width - c.measureText(text[i]).width; at.push(x); x += c.measureText(text[i]).width; } return { text, font, at, w: x }; };
    const put = (l, x, y) => { c.font = l.font; for (let i = 0; i < l.text.length; i++) c.fillText(l.text[i], x + l.at[i], y); };
    const rows = NAMES.map(n => [line(n.en, `${weight} ${A.em}px "DM Sans", sans-serif`, A.em * gap), line(n.zh, `500 ${A.em * .56}px "Noto Sans TC", "Microsoft JhengHei", sans-serif`, A.em * gap * .84)]);
    const k = Math.min(1, (A.w - A.pad * 2) / Math.max(...rows.map(r => r[0].w)));
    A.box = rows.map(([a, b], i) => { c.save(); c.translate(A.pad, i * A.row + 84); c.scale(k, k); const both = () => { put(a, 0, 0); put(b, (a.w - b.w) / 2, 78); };
      c.shadowColor = '#0f0'; c.fillStyle = '#0f0'; c.shadowOffsetX = 4000; for (const s of [26, 12]) { c.shadowBlur = s; c.save(); c.translate(-4000 / k, 0); both(); c.restore(); }
      c.shadowColor = 'transparent'; c.shadowOffsetX = c.shadowBlur = 0; c.fillStyle = '#f00'; both(); c.restore(); return a.w * k + A.pad * 2; });
    A.k = k; A.tall = tall; nameU.tNames.value?.dispose(); const t = new THREE.CanvasTexture(cv); t.format = THREE.RGFormat; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true;
    nameU.tNames.value = t; renderer.initTexture?.(t);
  }
  async function letters() {
    const en = NAMES.map(n => n.en).join(''), zh = NAMES.map(n => n.zh).join(''); let ok = false;
    for (let i = 0; i < 24 && !ok; i++) { try { const r = await Promise.all([document.fonts.load('300 80px "DM Sans"', en), document.fonts.load('400 80px "DM Sans"', en), document.fonts.load('500 50px "Noto Sans TC"', zh)]); ok = r[0].length && r[2].length; } catch { /* 沒有字型就用系統的 */ } if (!ok) await new Promise(r => setTimeout(r, 250)); }
    draw(upright()); layout(); await stage.prepare?.();                       /* 著色器先編譯好才顯示，第一次出現時不會頓 */
  }

  /* 排版：每個名字一塊平的板子。先量底下的地，照著平均的斜度放平，再抬到剛好蓋過最高的草；四個頂點就夠，不跟著小坡起伏 */
  function layout() {
    const tall = upright(); if (!sheet.box.length) return; if (sheet.tall !== tall) draw(tall);
    const L = tall ? tune.names.tall : tune.names.wide, az = L.azimuth * Math.PI / 180, t = L.turn * Math.PI / 180, R = [Math.cos(az), -Math.sin(az)], F = [-Math.sin(az), -Math.cos(az)];
    const e = [R[0] * Math.cos(t) + F[0] * Math.sin(t), R[1] * Math.cos(t) + F[1] * Math.sin(t)], f = [F[0] * Math.cos(t) - R[0] * Math.sin(t), F[1] * Math.cos(t) - R[1] * Math.sin(t)], P = [], UV = [], T = [], I = [], out = {};
    NAMES.forEach((n, i) => { const p = L.at[n.id]; if (!p) return;
      const unit = p.size / (sheet.em * sheet.k), w = sheet.box[i] * unit, h = sheet.row * unit * (p.stretch || L.stretch), pad = sheet.pad * unit, W = w - pad * 2, top = .11 * h, low = .11 * h; let s0 = 0, sa = 0, sb = 0, aa = 0, bb = 0, m = 0; const q = [];
      for (let j = 0; j <= 6; j++) for (let k = 0; k <= 16; k++) { const a = (k / 16 - .5) * W, b = mix(-h / 2 + low, h / 2 - top, j / 6), y = high(p.x + e[0] * a + f[0] * b, p.z + e[1] * a + f[1] * b); q.push([a, b, y]); s0 += y; sa += a * y; sb += b * y; aa += a * a; bb += b * b; m++; }
      const y0 = s0 / m, ka = clamp(sa / aa, -.12, .12), kb = clamp(sb / bb, -.12, .12); let up = 0; for (const [a, b, y] of q) up = Math.max(up, y - (y0 + ka * a + kb * b));
      const lift = Math.min(up, .06) + tune.names.lift, v = P.length / 3;
      for (const [x, y] of [[-.5, -.5], [.5, -.5], [-.5, .5], [.5, .5]]) { const a = x * w, b = y * h; P.push(p.x + e[0] * a + f[0] * b, y0 + ka * a + kb * b + lift, p.z + e[1] * a + f[1] * b); UV.push((x + .5) * sheet.box[i] / sheet.w, 1 - (i * sheet.row + sheet.row * (.5 - y)) / 1024); T.push(x + .5, i, p.gain || 1); }
      I.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); out[n.id] = { x: p.x, z: p.z, w: W, h: h - top - low, up }; });
    geometry(names, [['position', P, 3], ['uv', UV, 2], ['aT', T, 3]], I); return out;
  }

  /* ---------- 環：四個地方各一片平的圓，躺在水面上一點點；同一次畫完，沒有在用的在頂點就丟掉 ---------- */
  const rings = Array.from({ length: 4 }, () => new THREE.Vector2()), ringU = { uRing: { value: rings }, uBias: { value: .09 }, uWidth: { value: .004 }, uCol: { value: new THREE.Vector3() } };
  const ring = mesh(new THREE.ShaderMaterial({ uniforms: ringU, vertexShader: RING_VS, fragmentShader: RING_FS, ...look }), 14, 'Ring at the place');
  function circles() {
    const n = 96, m = 7, size = tune.ring.size * 1.2, y = LEVEL + tune.ring.lift, P = [], D = [], I = [], H = new Float32Array(n);
    SITES.forEach(s => { const a = atlas.anchors[s.i], base = P.length / 3;
      for (let j = 0; j <= m; j++) { const r = size * (.1 + .9 * j / m); for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2; H[i] = high(a.x + Math.cos(t) * r, a.z + Math.sin(t) * r) - LEVEL; }
        for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2; let h = 0, w = 0; for (let k = -4; k <= 4; k++) { const g = 5 - Math.abs(k); h += H[(i + k + n) % n] * g; w += g; }
          P.push(a.x + Math.cos(t) * r, y, a.z + Math.sin(t) * r); D.push(Math.cos(t) * r, Math.sin(t) * r, s.i, 1 - smooth(.035, .11, h / w)); } }                    /* 岸太高的地方，圓在岩石底下：先淡掉，不會切出一刀 */
      for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const v = base + j * n + i, q = base + j * n + (i + 1) % n; I.push(v, q, v + n, q, q + n, v + n); } });
    geometry(ring, [['position', P, 3], ['aD', D, 4]], I);
  }
  circles();

  /* ---------- 狀態 ---------- */
  const S = { last: [0, 0, 0, 0, 0], shown: false, letters: false, warm: true, stop: -1, hover: -1, all: 0, wipe: 0, tall: upright(), moving: false };
  const place = SITES.map(() => ({ on: false, wait: -1, t: 0, k: 0, h: 0 })), idx = id => SITES.findIndex(s => s.id === id);
  const resized = () => { const tall = upright(); if (tall !== S.tall) { S.tall = tall; layout(); } }; addEventListener('resize', resized);
  const ready = letters().catch(error => console.warn('names', error)).then(() => { S.letters = sheet.box.length > 0; });

  function setStop(id, { seconds = 0 } = {}) {
    S.stop = idx(id); const quick = !(seconds > 0) || reducedMotion;
    place.forEach((p, i) => { p.on = i === S.stop; if (!p.on) { p.wait = -1; if (quick) p.k = 0; return; } p.wait = quick ? 0 : seconds * tune.ring.arrive; p.t = quick ? 99 : 0; if (quick) p.k = 1; });
  }
  const setHover = id => { S.hover = idx(id); };

  function update(dt = 0, { k = 0 } = {}) {
    dt = clamp(dt || 0, 0, .1); const n = tune.names, r = tune.ring; let live = false;

    /* 名字：全景時完整，鏡頭靠近一個地方就跟著淡掉 */
    const want = S.shown && n.on && S.letters; S.all = reducedMotion ? (want ? 1 : 0) : clamp(S.all + (want ? dt / .15 : -dt / n.out), 0, 1); if (want) S.wipe = reducedMotion ? 9 : Math.min(9, S.wipe + dt); else if (!S.all) S.wipe = 0;
    for (let i = 0; i < 5; i++) show[i] = smooth(0, 1, (S.wipe - i * n.stagger) / n.wipe);
    const far = smooth(.06, .8, k), stay = S.stop < 0 ? null : n.near[SITES[S.stop].id], soft = reducedMotion ? 1 : 1 - Math.exp(-dt * 6); let seen = 0;
    for (let i = 0; i < N; i++) { if (S.stop >= 0) S.last[i] += ((stay?.[NAMES[i].id] || 0) - S.last[i]) * soft; hold[i] = S.stop < 0 && hold[i] >= 1 ? 1 : mix(1, S.last[i], far); seen = Math.max(seen, hold[i]); }
    const strong = S.all; nameU.uInk.value = n.ink * strong; nameU.uShade.value = n.shade * strong; nameU.uBias.value = n.bias; nameU.uCol.value.fromArray(n.colour);
    names.visible = S.letters && (S.warm || (strong * seen > .003 && S.wipe > 0)); live = S.all > 0 && S.wipe < n.wipe + n.stagger * 5;

    /* 環：到了才打開一次，之後停在很淡的一圈；離開就收掉 */
    let any = false;
    for (let i = 0; i < 4; i++) { const p = place[i], here = p.on && p.wait <= 0; if (p.on && p.wait > 0) p.wait -= dt;
      if (here) p.t += dt; p.k = clamp(p.k + (here ? dt / .12 : -dt / .4), 0, 1); const over = S.hover === i && S.shown && !p.on ? 1 : 0; p.h = reducedMotion ? over : p.h + (over - p.h) * (1 - Math.exp(-dt * 10)); if (p.h < .003 && !over) p.h = 0;
      const u = clamp(p.t / r.open, 0, 1), q = 1 - (1 - u) ** 3.4, glow = mix(r.power, r.rest, smooth(.25, 1, p.t / (r.open * 1.5)));
      rings[i].set(r.size * (p.k > 0 ? mix(.16, 1, q) : 1), r.on * Math.max(p.k * p.k * glow, p.h * r.hover * (p.k > 0 ? 0 : 1))); any ||= rings[i].y > .001; live ||= p.on && p.t < r.open * 1.5; }
    ringU.uWidth.value = r.width; ringU.uCol.value.fromArray(r.colour); ring.visible = any || S.warm; S.moving = live;
  }

  return {
    tune, layout, circles, group: root, state: S, ready,
    /* 自己的動態還在走：這時不要降低更新率 */
    get busy() { return S.moving; },
    show(on) { S.shown = !!on; S.warm = false; if (on) S.wipe = 0; },
    setStop, setHover, setTour() {}, update,
    dispose() { removeEventListener('resize', resized); root.removeFromParent(); nameU.tNames.value?.dispose(); for (const m of [names, ring]) { m.geometry.dispose(); m.material.dispose(); } }
  };
}
