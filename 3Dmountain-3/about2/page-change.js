/* 換頁（2026-12-26）：真的換網址（WordPress 每一頁都是自己的 PHP），看起來像同一個畫面。
   去：按下的地方冒出一顆玻璃水滴，裡面就是下一頁的第一個畫面 → 長大、把整個畫面包住、水靜下來 → 這時候才換網址。
   到：下一頁的第一格就是同一張圖（<head> 那一小段放的），字先進來，3D 準備好之後原地動起來。兩邊都沒有載入畫面。
   回：瀏覽器的上一頁＝縮回同一顆水滴，回到剛才按的地方；按 HOME＝水滴裡是首頁的水下。
   LOGO 和右上角的選單鈕從頭到尾都在（兩頁同一個位置），所以像沒有離開過。
   每一頁的第一張圖寫在 <script id="fi-pages" type="application/json">（WordPress 由主題自動輸出），這裡用網址去對：
     shots：[螢幕寬高比, 圖] 幾張；fit "fill"＝挑最接近這個螢幕的一張、剛好拉滿（首頁的水下：石頭貼著兩邊，每種螢幕構圖不同），near＝也挑最接近的一張、照 cover 裁，沒寫＝橫的一張、直的一張，照 cover 裁。
   沒有 WebGL、系統設定「減少動態」、清單裡沒有的頁：就是一般連結，由瀏覽器自己淡入淡出。網址 ?change=0：全部關掉。
   頁面要做的事：① <head> 放那一小段 ② 自己的畫面畫好時 window.__FI_LIVE__ = 1; dispatchEvent(new Event("fi-live"))
   可以給的：window.__FI_SNAP__（畫一格、回傳畫布：水滴邊緣折射用）、window.__FI_AGAIN__(hash)（從瀏覽器的記憶裡回來時把自己歸零，回傳 Promise） */
/* 這一頁自己的一份（2026-12-29）：開畫布之前先等顯示卡有空，進站才不會凍住。水滴的畫法和其他頁共用 inner-v3-3/glass.glsl.js，兩頁之間才會是同一顆 */
import { GLASS } from "../inner-v3-3/glass.glsl.js";

const W = window, doc = document, html = doc.documentElement, raf = W.requestAnimationFrame.bind(W), NOTE = "fi-change", PIC = "fi-still", OFF = /[?&]change=0(&|$)/.test(location.search), less = matchMedia("(prefers-reduced-motion: reduce)");
const T = { go: 1280, back: 980, wait: 2600, stuck: 7000, live: 800 }, TH = Math.tan(15 * Math.PI / 180);                /* 去、回、等圖、沒換成就退回來、交給 3D：毫秒 */
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, soft = k => k * k * k * (k * (k * 6 - 15) + 10), sleep = ms => new Promise(r => setTimeout(r, ms)), next = () => new Promise(r => raf(r)), warn = e => console.warn("page-change:", e?.message || e);
const key = u => { const x = new URL(u, doc.baseURI), id = x.searchParams.get("page_id"); return (x.origin + x.pathname).replace(/index\.(html|php)$/, "").replace(/\/$/, "") + (id ? "?" + id : ""); };
const pages = new Map(); try { for (const p of JSON.parse(doc.getElementById("fi-pages")?.textContent || "{}").pages || []) pages.set(key(p.url), p); } catch (e) { warn(e); }
const here = key(location.href), abs = u => new URL(u, doc.baseURI).href, say = (state, more) => { state === "home" ? html.removeAttribute("data-change") : html.setAttribute("data-change", state); W.dispatchEvent(new CustomEvent("fi-change", { detail: { state, ...more } })); };

/* ---------- 水滴：和頁內的水球同一段畫法 ---------- */
const VS = `#version 300 es
out vec2 v; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); v=p*.5+.5; gl_Position=vec4(p,0.,1.); }`;
const FS = `#version 300 es
precision highp float; precision highp sampler2D; in vec2 v; out vec4 C; uniform sampler2D snap; uniform vec4 uAt; uniform vec2 uHave;
${GLASS}
/* 水滴後面的畫面（有拍到就用拍到的，沒有就用水的顏色） */
vec3 back(vec2 u,float l){ return mix(mix(vec3(.10,.24,.36),vec3(.44,.62,.76),clamp(u.y,0.,1.)),textureLod(snap,clamp(u,.004,.996),l).rgb,uHave.x); }
void main(){ vec4 o=vec4(0.); vec2 as=vec2(uSz.x/uSz.y,1.);
  /* 按下去的地方先有兩圈細水紋 */
  { float g=min(uAt.z,1.); vec2 q=(v-uAt.xy)*as; float r=length(q), R=g*.34, w=.0016+.010*g, a=exp(-pow((r-R)/w,2.))+.55*exp(-pow((r-R*.62)/w,2.)); a*=(1.-g)*(1.-g)*.62*smoothstep(0.,.10,g); o=vec4(vec3(.92,.97,1.)*a,a); }
  Ball k=ballAt(v); vec2 cs=uBc.xy/-uBc.z/uPj.xy*.5+.5; float sh=1.-smoothstep(.96,1.42,length((v-cs)*as*uSz.y)/k.R); vec4 b=vec4(0.);
  if(uK.y<1.&&k.a>0.){ vec3 e=k.e,n=k.n; float nv=clamp(-dot(e,n),0.,1.), F=.02+.98*pow(1.-nv,5.); vec3 g=mix(back(v-n.xy*.03,2.5)*1.06,world(k),uHave.y); float ring=smoothstep(.80,.965,k.m);
    if(ring>0.){ vec2 d=n.xy*(.10+.55*pow(k.m,6.))*k.R/uSz.y/as; g=mix(g,vec3(back(v-d*.92,3.).r,back(v-d,3.).g,back(v-d*1.08,3.).b)*vec3(.94,.99,1.04)+.02,ring*.86); }
    vec3 sky=mix(vec3(.30,.46,.60),vec3(.86,.94,1.),n.y*.5+.5); g=1.-(1.-g)*(1.-sky*clamp(F*1.1,0.,1.)); g+=shine(k,mat3(1.),normalize(vec3(-.52,.62,.58))); b=vec4(clamp(g,0.,1.)*k.a,k.a); }
  if(uK.y>0.){ vec4 q=wet(k); b=mix(b,q,uK.y); }
  float s=sh*sh*.20*uK.z*(1.-uK.y); o=vec4(o.rgb*(1.-s),o.a+s*(1.-o.a)); C=b+o*(1.-b.a); }`;

let gl = null, cv, host, fit = "", prog, U = null, blank = null, snapT = null, making = null, W0 = 4, H0 = 4, busy = "", at = [.5, .5], art = null, show = 0, have = 0;
const arts = new Map();                                                                                                     /* 圖的網址 → {src, data, bmp, tex, w, h} */
function make() {
  cv = doc.createElement("canvas"); cv.width = cv.height = 4; cv.style.cssText = "display:block;width:100%;height:100%"; gl = cv.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: "high-performance" }); if (!gl) throw new Error("no WebGL2");
  host = doc.createElement("div"); host.id = "fi-change"; host.setAttribute("aria-hidden", "true"); host.style.cssText = "position:fixed;left:0;top:0;width:100%;height:100lvh;z-index:60;visibility:hidden;touch-action:none"; host.attachShadow({ mode: "open" }).append(cv); doc.body.append(host);
  prog = gl.createProgram(); [VS, FS].forEach((s, i) => { const x = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(prog, x); }); gl.linkProgram(prog);
  cv.addEventListener("webglcontextlost", () => { gl = U = null; making = null; host.remove(); for (const j of arts.values()) j.then(a => { a.tex = null; }, () => { }); });
}
/* 顯示卡在背景編譯，編好才用；畫布平常只有 4 個點大，不佔記憶體 */
const ready = () => making ||= (async () => {
  if (!gl) { await W.__FI_LULL__?.(); make(); } const x = gl.getExtension("KHR_parallel_shader_compile"), end = performance.now() + 5000; while (x && !gl.getProgramParameter(prog, x.COMPLETION_STATUS_KHR) && performance.now() < end) await sleep(16);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) + gl.getAttachedShaders(prog).map(s => gl.getShaderInfoLog(s)).join("\n"));
  gl.useProgram(prog); const u = {}; for (const n of ["pic", "map", "snap", "uBc", "uPj", "uFit", "uK", "uLook", "uSz", "uFl", "uT", "uSeed", "uLive", "uAt", "uHave"]) u[n] = gl.getUniformLocation(prog, n); gl.uniform1i(u.pic, 0); gl.uniform1i(u.map, 1); gl.uniform1i(u.snap, 2);
  const dot = (unit, c) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(c)); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); return t; };
  blank = dot(0, [40, 96, 140, 255]); dot(1, [150, 90, 40, 255]); snapT = dot(2, [70, 110, 140, 255]); U = u;
})().catch(e => { making = null; throw e; });
const upload = (unit, t, src) => { const D = gl.TEXTURE_2D; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(D, t); gl.texImage2D(D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.texParameteri(D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.generateMipmap(D); };

/* 下一頁的圖：先把檔案抓好（滑過去、打開選單的時候），按下去才放進顯示卡 */
const srcOf = p => { const a = innerWidth / innerHeight, L = p.shots; return abs((p.fit || p.near ? L.reduce((x, y) => Math.abs(Math.log(y[0] / a)) < Math.abs(Math.log(x[0] / a)) ? y : x) : L.find(s => s[0] < 1 === a < 1) || L[0])[1]); };
const fetched = p => { const src = srcOf(p); if (!arts.has(src)) { const job = (async () => { const r = await fetch(src); if (!r.ok) throw new Error(src + " " + r.status); const b = await r.blob(), data = await new Promise((ok, no) => { const f = new FileReader; f.onload = () => ok(f.result); f.onerror = no; f.readAsDataURL(b); }); return { src, blob: b, data, tex: null, w: 0, h: 0 }; })(); arts.set(src, job); job.catch(() => arts.delete(src)); } return arts.get(src); };
async function load(p) { const a = await fetched(p); await ready(); if (!a.tex) { const bmp = await createImageBitmap(a.blob, { premultiplyAlpha: "none", colorSpaceConversion: "none" }); a.w = bmp.width; a.h = bmp.height; const t = gl.createTexture(); upload(0, t, bmp); bmp.close(); a.tex = t; } return a; }
function size() { host.style.height = fit ? "100%" : "100lvh"; const k = Math.min(devicePixelRatio || 1, 1.25, Math.sqrt(2.6e6 / (innerWidth * innerHeight))), b = host.getBoundingClientRect(), w = Math.round(b.width * k), h = Math.round(b.height * k); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } W0 = w; H0 = h; }
function shoot() { have = 0; try { const c = W.__FI_SNAP__?.(); if (c?.width) { gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); upload(2, snapT, c); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); have = 1; } } catch (e) { warn(e); } }
/* 用完把大圖和畫布還回去（留著檔案，下一次不用再抓） */
function cool() { if (busy || !gl) return; for (const [k, j] of arts) j.then?.(a => { if (a.tex && !busy) { gl?.deleteTexture(a.tex); a.tex = null; } }); cv.width = cv.height = 4; gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, snapT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([70, 110, 140, 255])); have = 0; }

/* t 0…1：0 還沒有、1 整個畫面就是下一頁的圖（完全不動，和下一頁的 <img> 一樣） */
function draw(t, clock) {
  const a = W0 / H0, full = Math.hypot(a / 2, .5) * 1.10, first = .030, e = soft(clamp((t - .05) / .95)), born = ss(0, .16, t) * (1 + .22 * Math.sin(clamp(t / .22) * Math.PI)), R = first * (full / first) ** e * (t < .16 ? Math.max(.02, born) : 1), grow = R / full, m = ss(.04, .74, t), x = mix(at[0], .5, m), y = mix(at[1], .5, m);
  const D = 1 / Math.sin(Math.atan(2 * R * TH)), done = t >= 1, live = 1 - ss(.80, .99, t);
  gl.viewport(0, 0, W0, H0); gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, art?.tex || blank);
  gl.uniform4f(U.uBc, (x - .5) * 2 * TH * a * D, (y - .5) * 2 * TH * D, -D, 1); gl.uniform4f(U.uPj, TH * a, TH, 0, 0); gl.uniform4f(U.uFit, .5, .5, .94, art && !fit ? art.w / art.h : a); gl.uniform4f(U.uK, done ? 1 : ss(.26, .93, grow), done ? 1 : ss(.24, .50, grow), 1, Math.max(2, R * H0)); gl.uniform2f(U.uLook, (at[0] - .5) * .10 * (1 - m), 0); gl.uniform2f(U.uSz, W0, H0); gl.uniform4f(U.uFl, 1, art ? art.h : 1, 0, 0);
  gl.uniform1f(U.uT, clock); gl.uniform1f(U.uSeed, 0); gl.uniform1f(U.uLive, done ? 0 : live); gl.uniform4f(U.uAt, at[0], at[1], done ? 1 : clamp(t / .42), 0); gl.uniform2f(U.uHave, have, done ? 1 : show); gl.drawArrays(gl.TRIANGLES, 0, 3);
}
/* 慢的一格只會停一下，不會跳；圖還沒到，水滴先在原地等 */
const play = (ms, from, to, gate) => new Promise(ok => {
  let t = 0, was = 0, held = 0, over = false; const end = v => { if (over) return; over = true; clearTimeout(late); if (v && gl && U) { show = 1; draw(to, 20); } ok(v); }, late = setTimeout(() => end(!gate || !!art), ms * 2 + (gate ? T.wait : 0) + 1600), t0 = performance.now();
  raf(function f(now) { if (over) return; if (gone || !gl || !U) return end(false); const dt = was ? Math.min(34, now - was) : 0; was = now; if (gate && !art && t >= .24) { held += dt; if (held > T.wait) return end(false); } else t += dt / ms; if (art) show = Math.min(1, show + dt / 240); if (t >= 1) return end(true); draw(mix(from, to, t), 20 + (now - t0) / 1000); raf(f); });
});

/* 蓋滿之後放一張一模一樣的 <img>：下一頁的第一格就是同一個東西；3D 萬一被收走，畫面也還在 */
function still(src) { let i = doc.getElementById("fi-still"); if (!src) return i?.remove(); if (i && !seen && !doc.getElementById("fi-wait")) { i.id = "fi-wait"; i = null; } /* 這一頁自己的 3D 還沒好就要離開：原本那張第一張圖留著（fi-wait），等一下回來底下才不是空的 */ if (!i) { i = new Image; i.id = "fi-still"; i.alt = ""; i.decoding = "sync"; doc.body.append(i); } i.style.cssText = `position:fixed;left:0;top:0;width:100%;height:${fit ? "100%" : "100lvh"};max-width:none;object-fit:${fit || "cover"};z-index:60;pointer-events:none`; i.src = src; return i; }
async function fade(i, ms) { if (!i) return; i.style.transition = `opacity ${ms}ms cubic-bezier(.4,0,.6,1)`; await next(); await next(); i.style.opacity = 0; await sleep(ms + 60); i.remove(); }
const stop = e => { if (!busy) return; if (e.type === "keydown" && (e.metaKey || e.ctrlKey || e.altKey || /^F\d/.test(e.key || ""))) return; e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault(); };
for (const k of ["wheel", "touchstart", "touchmove", "pointerdown", "keydown", "click"]) addEventListener(k, stop, { capture: true, passive: false });

/* ---------- 去 ---------- */
let guard = 0, gone = false, seen = false;
/* 水滴還在長大，人已經按了瀏覽器的上一頁：這一次不算。再回到這一頁的時候，水滴不能繼續長、也不能自己跳走 */
addEventListener("pagehide", () => { if (busy === "going") { gone = true; if (host) host.style.visibility = "hidden"; } });
const beside = to => { if (to.search) return 0; const n = W.navigation, i = n?.currentEntry?.index, k = key(to.href); if (!(i >= 0)) return 0; const e = n.entries(); for (const d of [-1, 1]) { let j = i + d; while (e[j] && key(e[j].url) === here) j += d; if (e[j] && key(e[j].url) === k) return j - i; } return 0; };      /* 前一頁或後一頁就是要去的地方：用瀏覽器記憶裡那一份，不用重新載 */
function leave(to, p) {
  const k = key(to.href), note = { t: Date.now(), from: here, to: k, hash: to.hash, fit: p?.fit || "" }; try { if (art) sessionStorage.setItem(PIC, art.data); else sessionStorage.removeItem(PIC); sessionStorage.setItem(NOTE, JSON.stringify(note)); } catch (e) { warn(e); }
  try { if (p?.turn) sessionStorage.setItem("fi-turn", JSON.stringify({ t: note.t, from: location.pathname.split("/").pop() || "index.html", s: art?.data || "" })); else sessionStorage.removeItem("fi-turn"); } catch { }                                                                    /* 最新消息那一頁認得的寫法 */
  const d = beside(to); if (d) history.go(d); else location.href = to.href;
}
export async function go(url, { x = innerWidth / 2, y = innerHeight / 2 } = {}) {
  if (busy) return; const to = new URL(url, doc.baseURI), p = pages.get(key(to.href)); art = null; fit = p?.fit || ""; gone = false; if (OFF || less.matches || !p) { busy = "covered"; guard = setTimeout(back, T.stuck); return leave(to, p); }      /* 沒有轉場也要記住「正在離開」：連按兩下 HOME 不能退兩頁 */
  busy = "going"; show = 0; let ok = false, pic = null;
  try { load(p).then(a => { art = a; }, warn); await ready(); size(); const b = host.getBoundingClientRect(); at = [clamp(x / b.width), 1 - clamp(y / b.height)]; shoot(); say("going", { url: to.href }); draw(0, 20); host.style.visibility = "visible"; ok = await play(T.go, 0, 1, true); } catch (e) { warn(e); }
  if (ok && !gone) { const i = pic = still(art.data); i.style.opacity = 0; try { await i.decode(); } catch { } i.style.transition = "opacity .16s linear"; await next(); i.style.opacity = 1; await sleep(190); }
  if (gone) { gone = false; if (busy === "going") { pic?.remove(); if (host) host.style.visibility = "hidden"; busy = ""; say("home"); setTimeout(cool, 400); } return; }      /* 中途按了上一頁：回來的時候什麼都不留，頁面照樣能按 */
  busy = "covered"; say("covered", { url: to.href }); guard = setTimeout(back, T.stuck); leave(to, p);
}

/* ---------- 回 ---------- */
/* 瀏覽器的上一頁（這一頁從記憶裡拿出來）：同一顆水滴縮回去，回到剛才按的地方 */
async function back() {
  clearTimeout(guard); if (busy !== "covered") return; busy = "back"; say("back"); await next();
  if (gl && U && art?.tex && !gl.isContextLost()) { size(); show = 1; draw(1, 20); host.style.visibility = "visible"; await next(); still(); await next(); await play(T.back, 1, 0); } else await fade(doc.getElementById("fi-still"), 500);
  still(); if (host) host.style.visibility = "hidden"; busy = ""; say("home"); setTimeout(cool, 1500);
}
/* 有人指名要到這一頁（例如按了 HOME），而這一頁還在瀏覽器的記憶裡：先蓋著那張圖，自己歸零，再打開 */
async function again(k) {
  clearTimeout(guard); let s = null; try { s = sessionStorage.getItem(PIC); } catch { } busy = "covered"; fit = k.fit || ""; say("covered"); const i = s ? still(s) : doc.getElementById("fi-still"); if (host) host.style.visibility = "hidden";
  try { await Promise.race([Promise.resolve(W.__FI_AGAIN__?.(k.hash)), sleep(5000)]); } catch (e) { warn(e); } await next(); await next(); if (i) i.style.zIndex = "var(--fi-z, 1)"; busy = ""; say("home"); await fade(i, T.live); setTimeout(cool, 400);
}
const take = () => { try { const k = JSON.parse(sessionStorage.getItem(NOTE) || "null"); sessionStorage.removeItem(NOTE); sessionStorage.removeItem("fi-turn"); return k && k.to === here && Date.now() - k.t < 15e3 ? k : null; } catch { return null; } };
addEventListener("pageshow", e => { if (!e.persisted) return; const k = take(); k ? again(k) : back(); });
addEventListener("pageswap", e => { const v = e.viewTransition; if (v) for (const k of ["ready", "finished", "updateCallbackDone"]) v[k]?.catch(() => { }); });      /* 下一頁沒有開這個功能的話，瀏覽器會在主控台喊一聲：不是錯 */
/* 換網址那一格由瀏覽器留住舊畫面；兩邊是同一張圖，它自己的淡入淡出就不用了 */
addEventListener("pagereveal", e => { const v = e.viewTransition, n = () => { }; if (v && (html.dataset.from === "change" || busy)) { v.ready.catch(n); v.finished.catch(n); v.skipTransition(); } });

/* ---------- 到：自己的 3D 畫好了，那張圖原地淡掉 ---------- */
const live = () => { if (seen) return; seen = true; for (const id of ["fi-still", "fi-first", "fi-wait", "turn-still"]) fade(doc.getElementById(id), T.live); setTimeout(() => W.__FI_LINE__ ? W.__FI_LINE__(early) : early(), 4200); }; addEventListener("fi-live", live); if (W.__FI_LIVE__) live();

/* ---------- 哪些連結：清單裡有的頁。滑過去、手指碰到、打開選單的時候就先準備 ---------- */
const mine = a => { if (!a || a.hasAttribute("data-v3") || a.hasAttribute("download") || a.target && a.target !== "_self") return null; const u = new URL(a.href, doc.baseURI), k = key(u.href); return k !== here && u.origin === location.origin && pages.has(k) ? a : null; }, pick = e => mine(e.target.closest?.("a[href]")), asked = new Set;
export function prepare(url, all = true) {
  const k = key(url), p = pages.get(k); if (OFF || less.matches || !p || busy) return; ready().catch(warn); fetched(p).catch(warn); if (!all || asked.has(k)) return; asked.add(k); const to = abs(url).split("#")[0];
  if (HTMLScriptElement.supports?.("speculationrules")) { const s = doc.createElement("script"); s.type = "speculationrules"; s.textContent = JSON.stringify({ prefetch: [{ source: "list", urls: [to], eagerness: "immediate" }] }); doc.head.append(s); } else { const l = doc.createElement("link"); l.rel = "prefetch"; l.href = to; l.as = "document"; doc.head.append(l); }
  for (const m of p.modules || []) { const l = doc.createElement("link"); l.rel = "modulepreload"; l.href = abs(m); doc.head.append(l); }
}
/* 畫面上看得到的連結（不在選單裡的）：這一頁忙完就先把水滴和那一頁的第一張圖準備好。手機沒有「滑過去」，一碰就要出現 */
const early = () => new Promise(ok => (W.requestIdleCallback || (f => setTimeout(f, 400)))(() => { const a = [...doc.querySelectorAll("a[href]")].find(a => !a.closest(".cm-menu") && mine(a)); if (a) prepare(a.href, false); ok(making); }, { timeout: 4000 }));
const menu = () => { for (const a of doc.querySelectorAll(".cm-menu a[href]")) if (mine(a)) prepare(a.href, false); };
for (const k of ["pointerover", "focusin", "touchstart"]) doc.addEventListener(k, e => { const a = pick(e); if (a) prepare(a.href); else if (e.target.closest?.("[aria-controls='cm-menu']")) menu(); }, { passive: true });
addEventListener("click", e => { if (busy || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; const a = pick(e); if (!a) return; e.preventDefault(); e.stopImmediatePropagation(); const r = a.getBoundingClientRect(), keys = !e.clientX && !e.clientY; go(a.href, keys ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : { x: e.clientX, y: e.clientY }); }, true);
W.__FI_CHANGE__ = { go, prepare, pages, T, get state() { return busy; }, async test(url, x = .5, y = .5) { const p = pages.get(key(url)); fit = p.fit || ""; art = await load(p); at = [x, 1 - y]; size(); shoot(); show = 1; }, draw(t, c = 20) { draw(t, c); host.style.visibility = "visible"; }, get cv() { return cv; } };
