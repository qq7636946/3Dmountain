/* 山谷地圖・舞台（2026-12-24）
   一片自己的地：不再載入首頁的山谷模組，只用 three.js、relief.js（地、水、樹）和 river-light.js（河裡的光）。
   這裡負責：開繪圖器、擺鏡頭、把整片地畫到一張圖，再疊上鏡頭的景深、光圈和去鋸齒，畫到螢幕。
   鏡頭由 flight.js 決定：每一格寫進 framing（方位、俯角、距離、視角、看的點、滾轉、平移），look() 照著擺。
   對外：render(dt,{moving})、due(now,moving)、look()、select(i)、hover(i)、run(from,to,seconds)、prepare()、resize()。
   網址開關（測試用）：?msaa=0|2|4 邊緣取樣幾次、?gov=0 不自動調解析度（?gov=.7 移動時固定）、?fps=30 停著時一秒幾格、?lens=0 不要景深。 */
import * as THREE from 'three';

/* 地和光的程式：這個檔案一執行就去拿，不等別人。河光的檔案還沒有時，山谷照樣看得到 */
const landMod = import('./relief.js'); landMod.catch(() => {});
const lightMod = import('./river-light.js').catch(() => null);

const BASE = new URL('./', import.meta.url).href, Q = new URLSearchParams(location.search), HALF = THREE.HalfFloatType, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const SKY = 0x0b1a26;                                                      /* 地的盡頭淡進去的顏色 */
const ANCHORS = [[-2.3856, .135, -1.46809], [3.6148, .135, -1.88878], [2.7468, .135, 2.27578], [-2.3912, .135, .40032]];       /* 四個地方：AI、上市櫃、未上市、衍生性 */
const LAKE = { center: [.1218, .105, -.0564], radius: .5628, outer: 2.1878 };

/* ---------- 著色器 ---------- */
const QUAD_VS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const SAFE = 'vec4 safe(vec4 v){return min(max(mix(v,vec4(0.),equal(floatBitsToUint(v)&uvec4(0x7f800000u),uvec4(0x7f800000u))),vec4(0.)),vec4(40.));}';
/* 景深的形狀：0 清楚 … 1 最糊。中間一條（和左右）清楚，往外漸漸離焦 */
const SHAPE = `uniform vec4 uTilt,uTilt2;uniform float uAsp;   /* 量、焦點 y、清楚的半寬、過渡 ; 左右、下方、焦點 x、保留 */
  float shape(vec2 uv){float dy=uv.y-uTilt.y;dy*=dy<0.?uTilt2.y:1.;return smoothstep(uTilt.z,uTilt.z+uTilt.w,length(vec2((uv.x-uTilt2.z)*uAsp*uTilt2.x,dy)));}`;
/* 先縮成一半（四點各讀四個像素），再在一個圓裡取 32 點。半徑照位置連續變大，沒有分層，也就沒有重影；
   每一點先看它自己糊不糊，清楚的山不會暈到旁邊。亮的水光在圓裡攤開，像真的鏡頭 */
const HALF_FS = `varying vec2 vUv;uniform sampler2D tMap;uniform vec4 uUse;uniform vec2 uTx;${SAFE}
  vec4 s(vec2 u){return safe(texture2D(tMap,min(u,uUse.zw)));}
  void main(){vec2 u=vUv*uUse.xy;gl_FragColor=vec4((s(u+uTx)+s(u-uTx)+s(u+vec2(uTx.x,-uTx.y))+s(u+vec2(-uTx.x,uTx.y))).rgb*.25,1.);}`;
const LENS_N = 32;
const LENS_FS = `varying vec2 vUv;uniform sampler2D tMap;uniform vec2 uPx;uniform float uR;uniform vec3 uK[${LENS_N}];${SHAPE}
  void main(){float r=uR*shape(vUv);
    if(r<.2){gl_FragColor=textureLod(tMap,vUv,0.);return;}
    float lod=max(0.,log2(r*.42)),ws=.001;vec3 sum=textureLod(tMap,vUv,0.).rgb*.001;
    for(int i=0;i<${LENS_N};i++){vec3 k=uK[i];vec2 u=vUv+k.xy*r*uPx;
      float w=clamp(uR*shape(u)-k.z*r*.9+1.,0.,1.)*(1.-.30*k.z*k.z);
      sum+=textureLod(tMap,u,lod).rgb*w;ws+=w;}
    gl_FragColor=vec4(sum/ws,1.);}`;
const FINAL_FS = `varying vec2 vUv;uniform sampler2D tMap,tL;uniform vec2 uTx,uHx;uniform vec4 uUse;
  uniform vec4 uLight;                 /* 焦點 x、焦點 y、半徑、周圍壓暗 */
  uniform float uR,uFade,uSoft;${SHAPE}/* 最大半徑（像素）、整片的明暗、邊緣修平多少 */
  vec3 m(vec2 p){return texture2D(tMap,min(p,uUse.zw)).rgb;}
  vec3 edge(vec2 p,vec3 c,float k){    /* 沒有多重取樣的電腦：只在邊緣上，和旁邊四點平均一下 */
    vec3 n=m(p+vec2(0.,uTx.y)),s=m(p-vec2(0.,uTx.y)),e=m(p+vec2(uTx.x,0.)),w=m(p-vec2(uTx.x,0.));const vec3 L=vec3(.3,.59,.11);
    vec4 q=sqrt(max(vec4(dot(n,L),dot(s,L),dot(e,L),dot(w,L)),0.));float l=sqrt(max(dot(c,L),0.));
    float r=max(l,max(max(q.x,q.y),max(q.z,q.w)))-min(l,min(min(q.x,q.y),min(q.z,q.w)));
    float vq=abs(q.x+q.y-2.*l),hq=abs(q.z+q.w-2.*l),t=abs(vq-hq)/max(vq+hq,1e-3),g=min(1.,abs(dot(q,vec4(.25))-l)/max(r,1e-3)*1.6);
    return mix(c,(n+s+e+w)*.25,g*.62*smoothstep(.07,.20,r)*(1.-.6*t)*k);}
  void main(){
    float k=smoothstep(.4,2.6,uR*shape(vUv));vec3 c=vec3(0.);
    if(k<1.){vec2 p=vUv*uUse.xy;c=min(max(m(p),vec3(0.)),vec3(40.));if(uSoft>0.)c=edge(p,c,(1.-k)*uSoft);}
    if(k>0.){vec2 h=uHx*.5;c=mix(c,(texture2D(tL,vUv+h).rgb+texture2D(tL,vUv-h).rgb+texture2D(tL,vUv+vec2(h.x,-h.y)).rgb+texture2D(tL,vUv+vec2(-h.x,h.y)).rgb)*.25,k);}
    if(uLight.w>0.){vec2 p=(vUv-uLight.xy)*vec2(uAsp,1.);c*=1.-uLight.w*smoothstep(uLight.z,uLight.z*2.6+.2,length(p*vec2(.82,1.)));}
    c=sRGBTransferOETF(vec4(max(c,0.)*uFade,1.)).rgb;
    gl_FragColor=vec4(c+(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.,1.);   /* 正負半階的固定抖動：暗部的漸層不會一條一條 */
  }`;

/* 載入的進度：每一段給一個終點和大約要幾秒，中間慢慢靠過去，不會停住也不會倒退 */
function progress(onStep) {
  let a = 0, b = 0, t0 = 0, T = 1, text = '', k = 0; const now = () => performance.now() / 1000;
  const tick = () => { k = Math.max(k, a + (b - a) * (1 - Math.exp(-2.4 * (now() - t0) / T))); onStep(k, text); }, id = setInterval(tick, 50);
  return { to(v, seconds, label) { tick(); a = k; b = v; T = seconds; t0 = now(); text = label; onStep(k, text); }, end() { clearInterval(id); onStep(1, ''); } };
}
const pause = ms => new Promise(r => setTimeout(r, ms));
const noLight = () => ({ group: null, uniforms: {}, update() {}, select() {}, hover() {}, run() {}, dispose() {}, missing: true });

export async function createStage({ canvas, reducedMotion = false, onStep = () => {} } = {}) {
  const T0 = performance.now(), mark = {}, at = name => { mark[name] = Math.round(performance.now()); }; at('start');
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('這個瀏覽器沒有開啟 WebGL2，無法顯示立體地景');
  const bar = progress(onStep); bar.to(.2, .4, '載入山谷');
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping; renderer.setClearColor(SKY, 1); renderer.debug.checkShaderErrors = Q.has('debug'); renderer.capabilities.getMaxAnisotropy(); at('context');      /* 這個數字現在先問好：等顯示卡忙著編譯時才問，會卡住 */

  /* ---------- 場景和鏡頭 ---------- */
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(23.1, 1, .1, 120); scene.matrixAutoUpdate = false; camera.matrixAutoUpdate = false;
  const framing = { azimuth: 320.3, entryAzimuth: 320.3, tilt: 64.367, distance: 17.121, fov: 23.1, tx: 1.07, ty: .079, tz: -1.02, roll: 2, shiftX: -.005, shiftY: -.089 };
  const tilt = { amount: .2, size: 1, focusY: .48, band: .17, soft: .32, sides: .4, bottom: .9, focusX: .5, radius: .023 }, light = { x: .5, y: .5, r: .42, dim: 0 }, out = { fade: 1, scale: 1 };
  const RAD = Math.PI / 180; let aspect = 1;
  /* 位置 = 看的點 + 距離 ×（sin 俯角 · sin 方位、cos 俯角、sin 俯角 · cos 方位）；再繞視線滾轉，畫面平移寫在投影裡（鏡頭不轉） */
  function look() {
    const f = framing, t = f.tilt * RAD, a = f.azimuth * RAD, s = Math.sin(t) * f.distance, P = camera.position, x = f.tx + s * Math.sin(a), y = f.ty + Math.cos(t) * f.distance, z = f.tz + s * Math.cos(a);
    const e = camera.projectionMatrix.elements, sx = 2 * (f.shiftX || 0), sy = 2 * (f.shiftY || 0); let still = P.x === x && P.y === y && P.z === z;
    P.set(x, y, z); camera.up.set(0, 1, 0); camera.lookAt(f.tx, f.ty, f.tz); if (f.roll) camera.rotateZ(f.roll * RAD);
    if (camera.fov !== f.fov || camera.aspect !== aspect) { camera.fov = f.fov; camera.aspect = aspect; camera.updateProjectionMatrix(); still = false; }
    if (e[8] !== sx || e[9] !== sy) { e[8] = sx; e[9] = sy; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); still = false; }
    camera.updateMatrix(); camera.updateMatrixWorld(true); return still;
  }

  /* ---------- 畫布和後製 ---------- */
  const rt = more => new THREE.WebGLRenderTarget(4, 4, { type: HALF, depthBuffer: false, ...more });
  const most = Math.min(4, renderer.capabilities.maxSamples || 0), map = rt({ depthBuffer: true, samples: Q.has('msaa') ? Math.min(most, +Q.get('msaa')) : most, resolveDepthBuffer: false });
  const half = rt({ generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), soft = rt();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qScene = new THREE.Scene(), qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  quad.frustumCulled = false; quad.matrixAutoUpdate = qScene.matrixAutoUpdate = qScene.matrixWorldAutoUpdate = false; qScene.add(quad);
  const V2 = () => ({ value: new THREE.Vector2() }), V4 = () => ({ value: new THREE.Vector4() }), shared = { uTilt: V4(), uTilt2: V4(), uAsp: { value: 1 }, uUse: { value: new THREE.Vector4(1, 1, 1, 1) } };
  const make = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ uniforms, vertexShader: QUAD_VS, fragmentShader, depthTest: false, depthWrite: false, toneMapped: false });
  const spiral = Array.from({ length: LENS_N }, (_, i) => { const r = Math.sqrt((i + .5) / LENS_N), a = i * 2.399963229728653; return new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, r); });
  const halve = make(HALF_FS, { tMap: { value: map.texture }, uUse: shared.uUse, uTx: V2() });
  const lens = make(LENS_FS, { tMap: { value: half.texture }, uPx: V2(), uR: { value: 0 }, uK: { value: spiral }, uTilt: shared.uTilt, uTilt2: shared.uTilt2, uAsp: shared.uAsp });
  const final = make(FINAL_FS, { tMap: { value: map.texture }, tL: { value: soft.texture }, uTx: V2(), uHx: V2(), uUse: shared.uUse, uTilt: shared.uTilt, uTilt2: shared.uTilt2, uAsp: shared.uAsp, uLight: V4(), uR: { value: 0 }, uFade: { value: 1 }, uSoft: { value: 0 } });

  /* 在 target 的格式下編譯（three 的著色器文字和要畫到哪裡有關）；不擋主執行緒，好了才往下走 */
  const tiny = new THREE.WebGLRenderTarget(8, 8, { type: HALF });
  function compile(object, cam, where = null, target = tiny) { renderer.setRenderTarget(target); try { return renderer.compileAsync(object, cam, where).catch(() => {}); } finally { renderer.setRenderTarget(null); } }
  const own = []; for (const m of [halve, lens]) { quad.material = m; own.push(compile(qScene, qCam)); } quad.material = final; own.push(compile(qScene, qCam, null, null)); at('post');

  /* ---------- 地、水、樹，和河裡的光 ---------- */
  const [land, glow] = await Promise.all([landMod, lightMod]); at('modules'); bar.to(.62, .9, '整理地形');
  const anchors = ANCHORS.map(a => new THREE.Vector3(...a)), warn = error => { console.warn('河光沒有載入', error); return noLight(); };
  const lit = (async () => { if (!glow?.createRiverLight) return noLight(); const r = await glow.createRiverLight({ THREE, renderer, scene, base: BASE }); r.places?.(anchors); return r; })().catch(warn);      /* 光和地同時準備 */
  const relief = await land.createRelief({ THREE, renderer, scene, river: glow ? { glsl: glow.RIVER_GLSL, uniforms: glow.riverUniforms } : null }), ground = relief.ground; at('land');
  const landReady = compile(scene, camera); bar.to(.82, .5, '準備光線'); const river = await lit; at('river');

  /* ---------- 大小 ----------
     畫布多大（W×H）是一回事，山谷畫多細（G.px，1＝和畫布一樣）是另一回事：map 一次配置好，慢的電腦移動時只用左下角的一塊（uUse），
     停下來以後幾格之內一點一點放大回來，看起來像對焦，不會跳。 */
  const G = { px: 1, top: 1, cap: 1, min: .5, gpu: 0, gap: 14, n: 0, cut: 0, last: 0, on: Q.get('gov') !== '0', fixed: +Q.get('gov') > 0 ? +Q.get('gov') : 0, fps: +Q.get('fps') || 0, slow: false, heavy: 0 };
  let W = 0, H = 0, dirty = false, fresh = 0; const size = [0, 0], drawn = new THREE.Vector2();      /* drawn：這一格真正畫了多少像素（光絲的粗細照它算） */
  function resize() {
    dirty = false; const w = innerWidth, h = innerHeight, budget = +Q.get('mp') || 3.2e6; let pr = Math.min(devicePixelRatio || 1, 1.5); pr = Math.min(pr, Math.sqrt(budget / Math.max(1, w * h))) * out.scale;
    if (Math.floor(w * pr) !== W || Math.floor(h * pr) !== H) { renderer.setPixelRatio(pr); renderer.setSize(w, h, false); renderer.getDrawingBufferSize(drawn); W = size[0] = drawn.x; H = size[1] = drawn.y; map.setSize(W, H); half.setSize(Math.max(1, W >> 1), Math.max(1, H >> 1)); soft.setSize(half.width, half.height); }
    aspect = w / Math.max(1, h); use(); fresh = 6;
  }
  function use() { const all = G.px > .996, w = all ? W : Math.max(8, Math.round(W * G.px)), h = all ? H : Math.max(8, Math.round(H * G.px));
    drawn.set(w, h); map.viewport.set(0, 0, w, h); map.scissor.set(0, 0, w, h); map.scissorTest = !all; shared.uUse.value.set(w / W, h / H, all ? 1 : (w - .5) / W, all ? 1 : (h - .5) / H);
    final.uniforms.uTx.value.set(1 / W, 1 / H); final.uniforms.uSoft.value = map.samples > 3 ? 0 : map.samples > 1 ? .5 : 1; halve.uniforms.uTx.value.set(w / W / W, h / H / H);
    final.uniforms.uHx.value.set(1 / soft.width, 1 / soft.height); lens.uniforms.uPx.value.set(1 / half.width, 1 / half.height); }
  addEventListener('resize', () => { dirty = true; });

  /* 顯示卡每一格花多久（瀏覽器有給計時器時）：用它決定移動時要少畫多少、停著時一秒畫幾格 */
  const X = gl.getExtension('EXT_disjoint_timer_query_webgl2'), idle = [], asked = [];
  const tic = () => { if (!X || asked.length > 3) return null; const q = idle.pop() || gl.createQuery(); gl.beginQuery(X.TIME_ELAPSED_EXT, q); return q; };
  const toc = q => { if (q) { gl.endQuery(X.TIME_ELAPSED_EXT); asked.push(q); } };
  function times() { while (asked.length && gl.getQueryParameter(asked[0], gl.QUERY_RESULT_AVAILABLE)) { const q = asked.shift(), ms = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; idle.push(q); if (ms > .05 && ms < 400) G.gpu = G.gpu ? G.gpu + (ms - G.gpu) * .2 : ms; } }
  function govern(moving) {
    const now = performance.now(), ms = Math.min(60, now - G.last), was = G.px; G.last = now; if (asked.length) times();
    if (moving) { G.n++;
      if (G.on && !G.fixed && !busy && G.n > 4) { G.gap += (ms - G.gap) * .16;
        if (G.gap > 20.5 && (!X || G.gpu > 10) && G.n - G.cut > 5) { G.cut = G.n; G.cap = Math.max(G.min, G.cap * clamp(Math.sqrt(12 / (G.gpu || 17)), .82, .96)); G.gap = 17; } }
      const goal = Math.min(G.top, G.fixed || G.cap); G.px = G.px > goal ? Math.max(goal, G.px - (G.n < 3 ? .5 : .05)) : Math.min(goal, G.px + .02);
    } else { if (G.n > 40 && G.gap < 17.4 && G.cap < 1 && (!X || G.gpu < 9)) G.cap = Math.min(1, G.cap + .05); G.n = G.cut = 0; G.gap = 14; G.px = Math.min(G.top, G.px + .045);
      if (X) { G.heavy = clamp(G.heavy + (G.gpu > 13 ? 1 : G.gpu < 7 ? -1 : 0), 0, 60); if (G.heavy > 40) G.slow = true; else if (!G.heavy) G.slow = false; } }        /* 停著也吃力：一秒三十格就好，水光走得慢，看不出來；閒下來再回到六十格 */
    if (G.px !== was) use();
  }

  /* ---------- 每一格 ---------- */
  const stats = { frames: 0, mark, G, get scale() { return +G.px.toFixed(3); }, get samples() { return map.samples; } }, flowing = { time: 0, camera, size: drawn, moving: false, reduced: reducedMotion };
  let rest = 0, beat = 0, lost = false, busy = true;
  function pass(material, target) { quad.material = material; renderer.setRenderTarget(target); renderer.render(qScene, qCam); }
  function render(dt = 0, { moving = false } = {}) {
    if (lost) return; if (dirty) resize();
    govern(moving); const still = look(); rest = moving || !still ? 0 : rest + dt; const q = moving || (stats.frames & 7) === 0 ? tic() : null;
    flowing.time += dt; flowing.moving = moving; relief.update(dt, flowing); river.update(dt, flowing);
    renderer.autoClear = true; renderer.setRenderTarget(map); renderer.render(scene, camera); renderer.autoClear = false;
    const U = final.uniforms, amount = tilt.amount > .001 && Q.get('lens') !== '0' ? tilt.amount : 0, R = H * tilt.radius * tilt.size * Math.min(1.3, amount / .7);        /* 最大的半徑：畫面高的 2.3 %（量 .7）*/
    shared.uTilt.value.set(amount, tilt.focusY, tilt.band, tilt.soft); shared.uTilt2.value.set(tilt.sides, tilt.bottom, tilt.focusX, 0); shared.uAsp.value = aspect;
    if (R > .4) { pass(halve, half); lens.uniforms.uR.value = R * half.height / H; pass(lens, soft); }
    U.uR.value = R > .4 ? R : 0; U.uLight.value.set(light.x, light.y, light.r, light.dim); U.uFade.value = out.fade;
    pass(final, null); toc(q); stats.frames++; if (fresh > 0) fresh--; if (!busy) keep(moving);
  }
  /* 要不要畫這一格：移動時每一格都畫；停著時快的電腦一秒六十格、慢的三十格（水光走得慢，看不出差別）；減少動態時停下來就不畫了；分頁看不到時不畫 */
  function due(now = performance.now(), moving = false) {
    if (lost || document.hidden) return false;
    if (!moving && !dirty && fresh < 2 && G.px > G.top - .004) { if (reducedMotion && rest > .6 && fresh < 1) return false; if (now - beat < (G.fps ? 1000 / G.fps - 6 : G.slow ? 27.4 : 10.8)) return false; }
    beat = now; return true;
  }

  /* ---------- 選取、指到、跑的光：交給河光 ---------- */
  const which = i => (Number.isInteger(i) && i >= 0 && i < 4 ? i : null), wake = n => { fresh = Math.max(fresh, n); };
  const select = i => { river.select(which(i)); wake(2); }, hover = i => { river.hover(which(i)); wake(2); }, run = (from, to, seconds) => { river.run(from, to, seconds); wake(2); };

  /* ---------- 顯示卡重設（極少見）：先用上一次停下來的畫面蓋著，畫布回來以後重新載入，回到同一個地方 ----------
     停下來一會兒以後留一張小圖：在顯示卡上縮小，非同步讀回來，不會卡住 */
  const K = { w: 0, h: 0, fb: null, pbo: null, sync: null, data: null, kept: false };
  function keep(moving) {
    if (K.sync) { if (gl.getSyncParameter(K.sync, gl.SYNC_STATUS) !== gl.SIGNALED) return; gl.deleteSync(K.sync); K.sync = null; gl.bindBuffer(gl.PIXEL_PACK_BUFFER, K.pbo); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, K.data); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.deleteBuffer(K.pbo); K.pbo = null; return; }        /* 讀完就丟，下次用新的：同一塊重複寫，瀏覽器會警告 */
    if (moving || rest < 1.4) { K.kept = false; return; } if (K.kept) return; K.kept = true; const w = 640, h = Math.max(1, Math.round(640 * H / W));
    K.fb ||= gl.createFramebuffer(); K.rb ||= gl.createRenderbuffer(); K.pbo = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, K.pbo); gl.bufferData(gl.PIXEL_PACK_BUFFER, w * h * 4, gl.STREAM_READ); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, K.fb);        /* 這一段直接對 WebGL 說話，最後把綁定還原成畫布，three 的紀錄就不會亂 */
    if (h !== K.h) { K.w = w; K.h = h; K.data = new Uint8Array(w * h * 4); gl.bindRenderbuffer(gl.RENDERBUFFER, K.rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, w, h); gl.bindRenderbuffer(gl.RENDERBUFFER, null); gl.framebufferRenderbuffer(gl.DRAW_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, K.rb); }
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); gl.blitFramebuffer(0, 0, W, H, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.LINEAR);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, K.fb); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.bindFramebuffer(gl.FRAMEBUFFER, null); K.sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  }
  function cover() { if (!K.data) return; const c = document.createElement('canvas'), g = c.getContext('2d'), d = new ImageData(K.w, K.h), row = K.w * 4; c.width = K.w; c.height = K.h; for (let y = 0; y < K.h; y++) d.data.set(K.data.subarray((K.h - 1 - y) * row, (K.h - y) * row), y * row); g.putImageData(d, 0, 0); c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none'; canvas.after(c); }
  function again() { const u = new URL(location.href), p = document.documentElement.dataset.place; let n = 0; try { n = +sessionStorage.getItem('valley-lost') || 0; sessionStorage.setItem('valley-lost', String(Date.now())); } catch { /* 沒有儲存空間 */ }
    if (Date.now() - n < 30000) return; u.searchParams.set('skip', '1'); if (p && p !== 'home') u.searchParams.set('place', p); location.replace(u); }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (lost) return; lost = true; cover(); });
  canvas.addEventListener('webglcontextrestored', again);

  /* ---------- 準備：著色器全部好了才畫第一張；量一次這台電腦畫一格要多久（取最快的一次），決定邊緣取樣幾次、移動時畫多細 ---------- */
  resize(); const prepare = () => compile(scene, camera), soon = (p, ms) => Promise.race([Promise.resolve(p).catch(() => {}), pause(ms)]);
  await Promise.all([landReady, river.group ? prepare() : null, soon(river.ready, 2500), soon(relief.ready, 900), ...own]); at('programs'); bar.to(.97, .4, '準備畫面');      /* 細的那張圖晚到的話，之後自己淡進來 */
  async function weigh(n) { let best = 0; for (let i = 0; i < n; i++) { G.gpu = 0; const t = performance.now(); render(0, { moving: true }); gl.flush();
      if (X) for (let k = 0; k < 60 && asked.length; k++) { await pause(2); times(); }
      else { const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); for (let k = 0; k < 60 && gl.getSyncParameter(s, gl.SYNC_STATUS) !== gl.SIGNALED; k++) await pause(2); gl.deleteSync(s); G.gpu = Math.max(.5, performance.now() - t - 5); }
      const wait = performance.now() - t; if (!G.gpu && wait > 120) G.gpu = wait;        /* 等很久都沒有答案，就是很慢 */
      if (G.gpu) best = best ? Math.min(best, G.gpu) : G.gpu; } return best; }
  tilt.amount = .62; look(); relief.update(1, flowing); const one = await weigh(1); at('first'); let ms = Math.min(one || 1e4, await weigh(2) || 1e4);        /* 1e4：量不到 */
  if (!Q.has('msaa')) for (const n of ms > 24 ? [0] : [2, 0]) if (ms < 1e4 && ms > (n ? 5.5 : 8) && map.samples > n) { map.samples = n; map.dispose(); use(); await weigh(1); ms = await weigh(2) || ms; }
  if (ms === 1e4) ms = 0; stats.weigh = +ms.toFixed(2); relief.setTier?.(ms > 24 ? 0 : ms > 11 ? 1 : 2);
  if (G.on && !G.fixed && ms > 12) { G.cap = clamp(Math.sqrt(11.5 / ms), G.min, 1); G.top = clamp(Math.sqrt(27 / ms), .6, 1); } G.slow = ms > 9; G.heavy = G.slow ? 60 : 0; G.n = G.cut = 0; G.gap = 14;
  tilt.amount = .2; G.px = G.top; G.gpu = ms; use(); fresh = 6; render(0); tiny.dispose(); busy = false; at('ready'); stats.load = Math.round(performance.now() - T0); bar.end();

  const atlas = { scene, camera, anchors, lake: { center: new THREE.Vector3(...LAKE.center), radius: LAKE.radius, outer: LAKE.outer }, resize };
  return { THREE, renderer, atlas, ground, relief, river, framing, tilt, light, out, map, render, resize, look, due, select, hover, run, prepare, stats, size };
}
