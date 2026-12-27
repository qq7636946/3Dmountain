/* 理念和頁尾的背景：一區一張圖，換圖時水面由下往上漫過去（畫法沿用上一版 world-principles.js，2026-12-26 改用我們的畫布）
   圖的網址寫在 page.js 每一區的 data-bg（手機 data-bg-phone） */
import * as THREE from "three";
import { clamp, ss } from "../core/road.js";
const FRAG = `
uniform sampler2D uOld,uNew;            // uOld: the globe, or the picture of the section above; uNew: the picture of the section that stands or comes
uniform vec4 uOldT,uNewT;               // where the screen lies in the picture: xy size, zw corner
uniform vec2 uRes,uLod;
uniform vec4 uPool;
uniform vec4 uCard,uBar;
uniform vec2 uDim;                      // how much of the section's words is on the screen: old picture, new picture
uniform vec4 uEdge;                     // x where the water line stands, y its slope, z strength, w its waviness
uniform float uTime,uOldPic,uReadyOld,uReady,uCardR,uFade,uGo;
varying vec2 vUv;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
float card(vec2 s,vec4 c,float r){vec2 p=s*uRes,m=(c.xy+c.zw)*.5,h=(c.zw-c.xy)*.5,q=abs(p-m)-h+r;return smoothstep(.75,-.75,length(max(q,0.))+min(max(q.x,q.y),0.)-r);}
// any photograph, bright or dark, gets the same evening light. While words stand on it the whole picture goes down evenly (no box behind the words), between the sections it opens up
float knee(float l,float a,float b){return l<a?l:a+b*(1.-exp((a-l)/b));}
vec3 grade(vec3 c,vec2 s,float wd,float glass){
 vec2 d=(s-uPool.xy)*uPool.zw;float L=dot(c,vec3(.25,.60,.15));
 c=mix(c,L*vec3(.62,.99,1.28),.32)*mix(.88,1.04,exp(-dot(d,d)));
 vec2 v=(s-.5)*vec2(.92,.98);c=mix(c,vec3(.016,.046,.084),smoothstep(.36,.90,length(v))*.34);
 c=mix(c,vec3(.075,.150,.225),wd*.30);   /* 字多的時候，後面的照片退一步：對比小一點、軟一點 */
 L=max(dot(c,vec3(.25,.60,.15)),.001);
 return c*mix(vec3(knee(L*.90,.30,.20)),vec3(.92,1.,1.07)*knee(L*.75,.22,.145),max(wd,glass*.6))/L;
}
vec3 deep(vec2 s){return mix(vec3(.027,.075,.122),vec3(.055,.125,.190),smoothstep(-.1,1.1,s.y));}
/* the front's own water edge (front/water-edge.js): the same glints, on a rising line instead of a ring */
float spark(vec2 q,float t,vec2 sc,float s){q=mat2(.819,.574,-.574,.819)*q;vec2 g=q*sc;g.x+=g.y*.3;vec2 i=floor(g);float h=hash(i+s);
 vec2 d=(fract(g)-.5-(vec2(hash(i+s+3.1),hash(i+s+7.7))-.5)*.5)/vec2(.17,.19+.14*h);return exp(-dot(d,d))*pow(max(0.,sin(t*(1.7+2.6*h)+h*41.)),3.)*step(.42,h);}
void main(){
 vec2 uv=vUv,bend=vec2(0.);float side=1.,L=0.,front=1.,band=0.,cr=.5,s=uEdge.z;
 if(uGo>.5){
  vec2 p=(uv-.5)*vec2(uRes.x/uRes.y,1.);float t=uTime,grit=.5;
  front=uEdge.x-mix(uv.y,uv.x,uEdge.y)+(noise(p*vec2(1.7,2.3)+vec2(0.,t*.05))-.5)*uEdge.w;
  float d=front/.017;band=exp(-abs(d)/2.0)*s;
  if(abs(d)<11.){
   cr=noise(p*vec2(22.,14.)+vec2(t*.2,-t*.3))*.6+noise(p*vec2(55.,34.)-vec2(t*.45,t*.15))*.4;
   grit=noise(p*38.+vec2(0.,t*.5))*.65+noise(p*120.-vec2(t*.4,0.))*.35;
   float near=smoothstep(11.,6.,abs(d));cr=mix(.5,cr,near);grit=mix(.5,grit,near);   // no seam where the fine water ends
   bend=(vec2(cr,grit)-.5)*.020*band;
  }
  side=uFade>=0.?uFade:smoothstep(0.,1.,d+(grit-.5)*1.1+(cr-.5)*.5);
  if(abs(d)<11.){float edge=side*(1.-side)*4.,crest=smoothstep(.44,.72,cr),zone=band*(.25+.75*side)+edge*.9*s;
   L=(spark(p,t,vec2(150.,50.),0.)+.75*spark(p,t*1.27,vec2(235.,78.),17.))*crest*zone*2.+smoothstep(.42,.82,cr)*band*.13+edge*smoothstep(.48,.80,cr)*.62*s;}
 }
 float glass=0.;if(uCard.w>0.)glass=max(card(uv,uCard,uCardR),card(uv,uBar,uCardR));
 float soft=glass*3.6;
 vec3 c=deep(uv);
 if(side>.001&&uReady>.001)c=mix(c,grade(texture2DLodEXT(uNew,uv*uNewT.xy+uNewT.zw+bend,max(uLod.y+soft+uDim.y*1.3,0.)).rgb,uv,uDim.y,glass),uReady);
 if(uGo>.5){
  /* fresh water behind the edge, it clears and the picture comes through; a wet shade on what stands in front of it */
  float wet=exp(-max(front,0.)/.150)*s;
  c=mix(c,mix(vec3(.022,.080,.145),vec3(.120,.320,.470),cr*cr*1.25)+vec3(.05,.17,.27)*exp(-max(front,0.)/.035)*s,wet*.90);
  if(side<.999){
   vec3 o=uOldPic<.5?texture2DLodEXT(uOld,uv,0.).rgb:mix(deep(uv),grade(texture2DLodEXT(uOld,uv*uOldT.xy+uOldT.zw,max(uLod.x+soft+uDim.x*1.3,0.)).rgb,uv,uDim.x,glass),uReadyOld);
   c=mix(o*(1.-.45*exp(-max(-front,0.)*30.)*s),c,side);
  }
  c+=vec3(.80,.90,1.)*L+vec3(.03,.13,.23)*band*(1.-side)*.5;
 }
 c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;
 gl_FragColor=vec4(c,1.);
}`;
const DRIFT = .08;
export function createPrinciples({ renderer, page, still, phone }) {
  const sec = page.querySelector(".en-principles"), ch = [...sec.querySelectorAll(".en-chapter")], foot = page.querySelector(".en-foot"), v4 = () => new THREE.Vector4(), v2 = () => new THREE.Vector2(), blank = new THREE.DataTexture(new Uint8Array([23, 43, 65, 255]), 1, 1); blank.needsUpdate = true;
  const u = { uOld: { value: blank }, uNew: { value: blank }, uOldT: { value: v4() }, uNewT: { value: v4() }, uRes: { value: v2() }, uLod: { value: v2() }, uPool: { value: v4() }, uCard: { value: v4() }, uBar: { value: v4() }, uDim: { value: v2() }, uEdge: { value: v4() }, uTime: { value: 0 }, uOldPic: { value: 0 }, uReadyOld: { value: 0 }, uReady: { value: 0 }, uCardR: { value: 0 }, uFade: { value: -1 }, uGo: { value: 0 } };
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: "varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}", fragmentShader: FRAG, uniforms: u, depthTest: false, depthWrite: false, blending: THREE.NoBlending })), size = v2(); quad.frustumCulled = false; scene.add(quad);
  const pics = ch.map(e => ({ url: phone && e.dataset.bgPhone || e.dataset.bg, tex: null, at: 0, w: 16, h: 9 }));
  let W = 1, H = 1, top = 0, words = [], end = 1, footTop = 0, cards = [], job = null, drawn = "", moved = 0; addEventListener("pointermove", () => { moved = performance.now(); }, { passive: true });
  const load = (calm, feed) => job ||= (async () => { renderer.getDrawingBufferSize(size); for (const x of pics) try { const r = await fetch(new URL(x.url, import.meta.url).href, { priority: "low" }); if (!r.ok) throw new Error(r.status); const f = await r.blob(), o = { imageOrientation: "flipY", premultiplyAlpha: "none", colorSpaceConversion: "none" }; let b = await createImageBitmap(f, o); const need = Math.max(size.x / b.width, size.y * (1 + DRIFT) / b.height); if (need < .72) { const w = Math.round(b.width * need); b.close(); b = await createImageBitmap(f, { ...o, resizeWidth: w, resizeQuality: "high" }); } await calm();
      const t = new THREE.Texture(b); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; await feed(t); Object.assign(x, { w: b.width, h: b.height, tex: t, at: performance.now() }); b.close(); } catch (e) { console.warn("背景圖沒有來：", x.url, e.message || e); } })();
  function cover(v, x, k) { const z = Math.max(size.x / x.w, size.y * (1 + DRIFT) / x.h), w = size.x / (x.w * z), h = size.y / (x.h * z), d = Math.min(1 - h, h * DRIFT); v.set(w, h, (1 - w) / 2, (1 - h) / 2 + d * (.5 - k)); return Math.max(-.25, -Math.log2(z) - .25); }
  return {
    load, scene, cam, get top() { return top; }, get second() { return words[1]?.box ?? top; }, enter: y => clamp((y - (top - H * 1.05)) / (H * .85)),
    /* 量一次：每一區的字從哪裡到哪裡、頁尾兩塊玻璃在哪裡（數字都是頁面裡的位置） */
    measure(w, h, zero, max) { W = w; H = h; end = max; const y = e => e.getBoundingClientRect(); top = y(sec).top - zero; words = ch.map(e => { const q = [...e.querySelectorAll("h2,h3,h4,p")].map(y).filter(r => r.width > 1); return { box: y(e).top - zero, first: Math.min(...q.map(r => r.top)) - zero, end: Math.max(...q.map(r => r.bottom)) - zero }; });
      words.forEach((w2, i) => { if (!i) { w2.from = w2.to = top; return; } const mid = (words[i - 1].end + w2.first) / 2; w2.from = mid - H; w2.to = Math.max(w2.from + H * .5, Math.min(mid, w2.box - H * .015)); }); footTop = y(foot).top - zero; cards = [...foot.querySelectorAll(".en-card")].map(e => { const r = y(e); return [r.left, r.top - zero, r.right, r.bottom - zero]; }); drawn = ""; },
    /* old(target)：把後面的地球畫進 target。回傳 false 表示這一格不用畫 */
    draw(y, time, rt, old) { renderer.getDrawingBufferSize(size); const enter = this.enter(y), now = performance.now(), ready = x => x?.tex ? ss(0, 700, now - x.at) : 0, key = `${y.toFixed(2)}|${size.x}|${size.y}`; if (enter >= 1 && drawn === key && pics.every(x => !x.tex || now - x.at > 900) && now - moved > 1500) return false; u.uRes.value.copy(size); u.uTime.value = still ? 0 : time % 600;
      const n = words.length; let i = 0; while (i < n - 1 && y > words[i + 1].from) i++; const w = words[i], x = pics[i], span = j => { const a = j ? words[j].from : top - H * 1.05, b = words[j + 1] ? words[j + 1].to : Math.max(end, a + 1); return clamp((y - a) / Math.max(1, b - a)); }, entering = enter < 1, q = i ? clamp((y - w.from) / Math.max(1, w.to - w.from)) : 1, wipe = !entering && q < 1, asp = clamp(W / H / 1.6, .25, 1);
      u.uNew.value = x.tex || blank; u.uReady.value = ready(x); let l1 = x.tex ? cover(u.uNewT.value, x, span(i)) : 0, l0 = 0; u.uGo.value = entering || wipe ? 1 : 0; u.uFade.value = -1;
      if (entering) { const k = ss(0, 1, enter), m = still ? 0 : 1; old(rt); u.uOld.value = rt.texture; u.uOldPic.value = 0; u.uEdge.value.set(k * 1.5 - .25, .24 * asp, ss(0, .1, k) * (1 - ss(.9, 1, k)) * m, .17 * ss(0, .12, k) * (1 - ss(.88, 1, k))); if (still || enter <= 1e-4) u.uFade.value = enter <= 1e-4 ? 0 : k; }
      else if (wipe) { const o = pics[i - 1], m = .15; u.uOldPic.value = 1; u.uOld.value = o.tex || blank; u.uReadyOld.value = ready(o); if (o.tex) l0 = cover(u.uOldT.value, o, span(i - 1)); u.uEdge.value.set(q * (1 + 2 * m) - m, .13 * asp, ss(0, .1, q) * (1 - ss(.9, 1, q)) * (still ? 0 : 1), .12 * ss(0, .12, q) * (1 - ss(.88, 1, q))); if (still) u.uFade.value = ss(.3, .7, q); }
      u.uLod.value.set(l0, l1); u.uPool.value.set(phone ? .55 : .7, .72, phone ? .9 : 1.5, 1.7); const z = size.x / W, dim = o => o ? (1 - ss(H * .6, H * .98, o.first - y)) * ss(H * .04, H * .36, o.end - y) : 0; u.uDim.value.set(dim(words[i - 1]), dim(w));
      const on = footTop - y < H * 1.02, put = (v, r) => on && r ? v.set(r[0] * z, (H - r[3] + y) * z, r[2] * z, (H - r[1] + y) * z) : v.set(0, 0, 0, 0), k = W > 760 ? 28 : 20; put(u.uCard.value, cards[0]); put(u.uBar.value, cards[1]); u.uCardR.value = k * z;
      renderer.setRenderTarget(null); renderer.render(scene, cam); drawn = entering || wipe ? "" : key; return true; }
  };
}
