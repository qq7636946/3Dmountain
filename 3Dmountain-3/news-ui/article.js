/* 2027-01-02 無縫換頁：換頁過來時文字先進場，照片、介面再依序出來；圖一直推近，等活的海畫好才化開；直接打開、重新整理照舊有圓環 */
/* 最新消息 · 文章內頁（2026-12-30）：進場、閱讀進度（上面那條、左右兩側）、選單、換頁。
   字和照片不等 3D，馬上出來；背景那片活的海在 article-sea.js，頁面閒下來才去拿。每一格只寫 transform 和 opacity，不讀版面。 */
const doc = document, html = doc.documentElement, body = doc.body, $ = id => doc.getElementById(id), ui = $('ui'), q = (s, r = ui) => r.querySelector(s), qa = (s, r = ui) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mq = s => matchMedia(s).matches, two = n => String(n).padStart(2, '0'), nap = ms => new Promise(r => setTimeout(r, ms)), frame = () => new Promise(r => requestAnimationFrame(r));
const reduced = mq('(prefers-reduced-motion: reduce)'), fine = mq('(hover: hover) and (pointer: fine)'), TURN = window.__TURN__, came = !!window.__TURN_IN__;
const flag = (n, c, v) => { const k = '$' + c; if (n[k] !== v) { n[k] = v; n.classList.toggle(c, v); } }, near = (dt, rate) => 1 - Math.exp(-dt * rate / 1000);
const A = window.FI_ARTICLE = { $, clamp, reduced, fine, menu: false, wake: null, y: 0, mouse: 0 };

/* ---------- 段落：開頭一站，內文每個小標題（h2）一站 ---------- */
const EN = { company: 'COMPANY NEWS', insight: 'INSIGHTS', event: 'EVENTS', press: 'PRESS' }, post = $('post'), text = $('read'), cat = post.dataset.cat, en = post.dataset.en || EN[cat] || 'LATEST NEWS', catName = q('.post-meta .c', post)?.textContent.trim() || '最新消息';
const heads = qa('h2', text), stops = [{ el: null, name: '開頭' }, ...heads.map(el => ({ el, name: el.textContent.trim() }))], N = stops.length;
const railIn = q('.v5-rail-in'), railFill = q('.v5-rail-fill'), topBar = q('.v5-top-bar > i'), arc = q('.v5-tele-ring .fg'), cur = q('.v5-tele-cur'), prog = q('.v5-tele-prog'), reticle = q('.v5-tele-reticle'), line = q('.v5-tele-line'), flowNum = q('.v5-flow-num'), veil = $('veil');
if (N < 2) html.classList.add('no-parts');
q('.v5-rail').style.setProperty('--n', N); q('.v5-tele-tot').textContent = '/ ' + two(N); q('.v5-top-no').textContent = '01'; q('.v5-top-zh').textContent = catName; q('.v5-top-en').textContent = q('.v5-tele-en').textContent = en;
q('.v5-rail-list').innerHTML = stops.map((s, i) => `<li><button type="button" class="v5-node" data-k="${i}"><span class="v5-gem" aria-hidden="true"><i class="v5-dot-ring"></i><i class="v5-tick"></i></span><b class="v5-no">${two(i + 1)}</b><span class="v5-zh"></span></button></li>`).join('');
q('.v5-tele-ticks').innerHTML = stops.map((s, i) => `<button type="button" class="v5-tele-tick" data-k="${i}" style="--t:${N > 1 ? i * 100 / (N - 1) : 0}%"></button>`).join('');
const nodes = qa('.v5-node'), ticks = qa('.v5-tele-tick'); stops.forEach((s, i) => { nodes[i].querySelector('.v5-zh').textContent = s.name; for (const b of [nodes[i], ticks[i]]) b.setAttribute('aria-label', s.name); });

/* 量一次位置：只在載入、換大小、圖片到齊時量 */
let at = [0], end = 1, H = 1, teleH = 206, now = -1, pct = -1, y = scrollY, lastY = y;
const cart = doc.createElement('div'); cart.className = 'v5-cart'; reticle.before(cart); cart.append(reticle);      /* 玻璃珠外面包一層，動外層 */
const slide = (p, g) => { topBar.style.transform = `scaleX(${Math.max(.04, p).toFixed(4)})`; railFill.style.transform = prog.style.transform = `scaleY(${g.toFixed(4)})`; cart.style.transform = `translate3d(0,${(g * teleH).toFixed(1)}px,0)`; }; let arcAt = -1, ring_ = 0, veilAt = -1;
const measure = () => { H = innerHeight; teleH = line.offsetHeight || 206; const t = text.getBoundingClientRect(), s = scrollY; at = stops.map(p => p.el ? p.el.getBoundingClientRect().top + s - H * .36 : 0); end = Math.max(1, t.bottom + s - H * .8); A.hero = $('hero').offsetHeight; paint(); };
/* 刻度照「第幾站」走，站和站之間照距離走 */
const where = v => { if (N < 2) return clamp(v / end); let i = 0; while (i < N - 1 && v >= at[i + 1]) i++; const a = at[i], b = i < N - 1 ? at[i + 1] : end; return clamp((i + clamp((v - a) / Math.max(1, b - a))) / N); };
function paint() {
  const p = where(y), k = N < 2 ? 0 : clamp(Math.floor(p * N + 1e-6), 0, N - 1), g = N < 2 ? p : clamp(p * N / Math.max(1, N - 1));
  slide(p, g); const ring = () => { arcAt = p; arc.style.strokeDashoffset = (100 - Math.max(4, p * 100)).toFixed(1); }; if (Math.abs(p - arcAt) >= .004) ring(); else if (p !== arcAt) { clearTimeout(ring_); ring_ = setTimeout(ring, 60); }   /* 圓圈走不到 0.7 點先不畫，停下來補到準 */
  const n = Math.round(p * 100); if (n !== pct) { pct = n; if (flowNum.firstChild) flowNum.firstChild.nodeValue = n; else flowNum.textContent = n; }
  if (k !== now) { now = k; cur.textContent = q('.v5-top-no').textContent = two(k + 1); railIn.style.setProperty('--sec', k); for (const set of [nodes, ticks]) set.forEach((b, i) => { if (i === k) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); b.classList.toggle('is-past', i < k); }); }
  const o = (clamp((y - H * .12) / (H * .62)) * .84).toFixed(3); if (o !== veilAt) veil.style.opacity = veilAt = o; A.y = y;
}
let due = 0; addEventListener('scroll', () => { if (!due) due = requestAnimationFrame(() => { due = 0; y = scrollY; paint(); flag(ui, 'is-read', y > H * .3); if (Math.abs(y - lastY) > 6) { flag(ui, 'is-away', y > lastY && y > H * .3 && !ride); lastY = y; } A.wake?.(); }); }, { passive: true });
let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(measure, 120); }); new ResizeObserver(() => { clearTimeout(rz); rz = setTimeout(measure, 120); }).observe(text);

/* ---------- 慢慢捲到一個地方；人一動就交還 ---------- */
let ride = 0; const halt = () => { cancelAnimationFrame(ride); ride = 0; };
function glide(to, ms = 1050) { halt(); const a = scrollY, t0 = performance.now(); to = clamp(to, 0, html.scrollHeight - innerHeight); if (reduced || Math.abs(to - a) < 2) return scrollTo(0, to); const f = t => { const k = Math.min(1, (t - t0) / ms), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; scrollTo(0, a + (to - a) * e); ride = k < 1 ? requestAnimationFrame(f) : 0; }; ride = requestAnimationFrame(f); }
for (const k of ['wheel', 'touchstart', 'pointerdown', 'keydown']) addEventListener(k, halt, { passive: true });
const go = k => glide(k ? at[k] + H * .36 - 150 : 0);

/* ---------- 內文一段一段浮上來 ---------- */
const seen = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { e.target.classList.add('is-seen'); seen.unobserve(e.target); } }, { rootMargin: '0px 0px -7% 0px' }); for (const e of [...text.children, ...qa('.more > *', doc)]) seen.observe(e);

/* ---------- 換頁：同一種水面轉場。首頁從哪一頁來就回哪一頁 ---------- */
{ const here = location.pathname.replace(/[^/]*$/, ''); let home = html.dataset.home || 'index.html'; try { const r = new URL(doc.referrer); if (r.origin === location.origin && r.pathname.replace(/[^/]*$/, '') === here && /\/(index[^/]*\.html)?$/.test(r.pathname)) home = r.pathname.split('/').pop() || home; } catch { }
  $('home').href = home; for (const a of doc.querySelectorAll('a[data-home]')) a.href = home + a.dataset.home; }
const leave = (href, el) => { const r = el.getBoundingClientRect(); if (TURN?.go) TURN.go(href, { x: r.x + r.width / 2, y: r.y + r.height / 2 }); else location.href = href; };
addEventListener('click', e => {
  if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; const t = e.target.closest?.('a[data-home], a[data-near], [data-turn], [data-k], [data-go], #capMid, #burger'); if (!t) return;
  if (t.dataset.k) go(+t.dataset.k); else if (t.id === 'burger') { menu(!A.menu); if (A.menu && !e.detail) nav.querySelector('ol a').focus(); } else if (t.id === 'capMid') go(0); else if (t.dataset.go) glide(text.offsetTop + $('page').offsetTop - 40);
  else if (t.dataset.turn) { const a = q(+t.dataset.turn < 0 ? '.near.is-prev' : '.near.is-next', doc); if (a) leave(a.href, t); } else leave(t.href, t);
  e.preventDefault(); e.stopImmediatePropagation(); if (e.detail) t.blur();
}, true);
for (const b of qa('[data-turn]')) b.disabled = !q(+b.dataset.turn < 0 ? '.near.is-prev' : '.near.is-next', doc);

/* ---------- 選單：和首頁同一個水底（index-v4/ui/deep.js），樣子在 turn/menu.css ---------- */
const burger = $('burger'), nav = $('cm-menu'), glow = q('.cm-glow'), G = { x: 0, y: 0, tx: 0, ty: 0 }; let deep = null, isVeil = false;
const jobs = new Set; let raf = 0, was = 0; const spin = t => { const dt = clamp(t - was, 0, 50); was = t; raf = 0; for (const j of jobs) if (!j(dt)) jobs.delete(j); if (jobs.size) raf = requestAnimationFrame(spin); }, run = j => { jobs.add(j); if (!raf) { was = performance.now(); raf = requestAnimationFrame(spin); } };
const drift = dt => { const k = near(dt, 3); G.x += (G.tx - G.x) * k; G.y += (G.ty - G.y) * k; glow.style.transform = `translate3d(${G.x.toFixed(1)}px,${G.y.toFixed(1)}px,0)`; return A.menu && Math.abs(G.tx - G.x) + Math.abs(G.ty - G.y) > .6; }, spot = () => { const r = burger.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
function menu(v) {
  if (v === A.menu) return; A.menu = v;
  if (v) { ui.classList.remove('is-veil', 'is-away'); ui.$isaway = undefined; isVeil = !!deep?.open(...spot(), 720); nav.classList.toggle('is-deep', isVeil); if (!isVeil) { G.x = innerWidth * .9; G.y = 40; G.tx = innerWidth * .62; G.ty = innerHeight * .4; run(drift); } }
  else if (isVeil) { isVeil = false; ui.classList.remove('is-veil'); deep.close(...spot(), 600, () => { }); }
  ui.classList.toggle('is-menu', v); burger.setAttribute('aria-expanded', v); burger.setAttribute('aria-label', v ? '關閉選單' : '選單'); $('page').inert = v; A.wake?.();
}
nav.addEventListener('click', e => { if (!e.target.closest('a,button')) menu(false); });
nav.addEventListener('pointermove', e => { if (isVeil) deep.move(e.clientX, e.clientY); else if (fine) { G.tx = e.clientX; G.ty = e.clientY; run(drift); } }, { passive: true }); nav.addEventListener('pointerdown', e => { if (isVeil) deep.drop(e.clientX, e.clientY); }, { passive: true });
nav.addEventListener('wheel', e => { if (nav.scrollHeight <= nav.clientHeight) e.preventDefault(); e.stopPropagation(); }, { passive: false });
addEventListener('keydown', e => {
  if (!A.menu || e.ctrlKey || e.metaKey || e.altKey) return; const done = () => { e.preventDefault(); e.stopImmediatePropagation(); }; if (e.key === 'Escape') { menu(false); burger.focus(); return done(); }
  const d = e.key === 'Tab' ? e.shiftKey ? -1 : 1 : { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d) { const L = [burger, ...nav.querySelectorAll('button,a[href]')].filter(n => n.getClientRects().length), i = L.indexOf(doc.activeElement); L[i < 0 ? d > 0 ? 1 : L.length - 1 : (i + d + L.length) % L.length].focus(); return done(); } if (e.key !== 'Enter' && e.key !== ' ') e.stopImmediatePropagation();
}, true);
/* 岩石先準備好（turn/rock.js，2027-01-02）：頁面開好、手停著就備 */
if (!reduced && !mq('(prefers-reduced-transparency: reduce)')) import('../turn/rock.js?v=1').then(async m => { const begun = new Promise(r => { const f = () => window.__LOAD__?.up ? setTimeout(f, 200) : r(); f(); }), d = await m.rock({ nav, burger, on: () => A.menu, begun }); if (!d) return; deep = d; d.gone = () => { isVeil = false; ui.classList.remove('is-veil'); nav.classList.remove('is-deep'); }; if (A.menu && !isVeil) isVeil = m.late(d, nav, ...spot()); }).catch(e => console.warn('選單的水底：', e?.message || e));

/* ---------- 環境水聲（按了才拿、才開）---------- */
{ const both = [$('sound'), $('hear')].filter(Boolean); let on = false, S = null; const press = async () => { on = !on; for (const b of both) b.setAttribute('aria-pressed', on); try { S ??= await import('../index3/music/music.js?v=3'); S.where('news'); await S.sound(on); } catch (e) { console.warn('水聲：', e?.message || e); } }; for (const b of both) b.addEventListener('click', e => { press(); if (e.detail) b.blur(); }); }

/* ---------- 滑鼠：小圓圈、玻璃邊的光、照片那片玻璃跟著轉一點 ---------- */
if (fine) {
  let lit = null, r = null; const slab = q('.slab', doc), sheen = q('.sheen', doc), M = { x: 0, y: 0, tx: 0, ty: 0 };
  const box = !reduced && body.appendChild(Object.assign(doc.createElement('div'), { className: 'cm-cursor', innerHTML: '<i></i><i></i>' })), [ring, dot] = box ? box.children : [], C = { x: 0, y: 0, rx: 0, ry: 0, s: 1, to: 1, on: false }; if (box) box.setAttribute('aria-hidden', 'true');
  const trail = dt => { const k = near(dt, 14); C.rx += (C.x - C.rx) * k; C.ry += (C.y - C.ry) * k; C.s += (C.to - C.s) * k; ring.style.transform = `translate3d(${C.rx.toFixed(1)}px,${C.ry.toFixed(1)}px,0) scale(${C.s.toFixed(3)})`; return Math.abs(C.x - C.rx) + Math.abs(C.y - C.ry) > .3 || Math.abs(C.to - C.s) > .004; };
  const lean = dt => { const k = near(dt, 4.2); M.x += (M.tx - M.x) * k; M.y += (M.ty - M.y) * k; A.mouse = M.x; if (y > H) return false; slab.style.transform = `rotateX(${(-M.y * 2.6).toFixed(3)}deg) rotateY(${(M.x * 4.2).toFixed(3)}deg)`; sheen.style.setProperty('--lx', (M.x * 60 + 22).toFixed(1)); sheen.style.setProperty('--ly', (M.y * 50 - 26).toFixed(1)); return Math.abs(M.tx - M.x) + Math.abs(M.ty - M.y) > .002; };
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return; const t = e.target.closest ? e.target : body, n = t.closest('[data-lit], .v4-glass'); if (n !== lit) { lit?.classList.remove('is-lit'); lit = n; if (lit) { r = lit.getBoundingClientRect(); lit.classList.add('is-lit'); } } if (lit) { lit.style.setProperty('--x', Math.round(e.clientX - r.left) + 'px'); lit.style.setProperty('--y', Math.round(e.clientY - r.top) + 'px'); }
    if (!box) return; M.tx = e.clientX / innerWidth * 2 - 1; M.ty = e.clientY / innerHeight * 2 - 1; if (y < H && slab && !A.menu) run(lean); C.x = e.clientX; C.y = e.clientY; if (!C.on) { C.on = true; C.rx = C.x; C.ry = C.y; box.classList.add('is-on'); html.classList.add('cm-mouse'); }
    dot.style.transform = `translate3d(${C.x}px,${C.y}px,0)`; const hot = !!t.closest('a,button,input,label'); C.to = hot ? 1.5 : 1; flag(box, 'is-glass', hot && !!(n || t.closest('.cm-menu, .pill, .orb'))); run(trail);
  }, { passive: true }); if (box) doc.addEventListener('mouseleave', () => { C.on = false; box.classList.remove('is-on'); });
}

/* ---------- 進場 ---------- */
const photo = q('.slab img', doc), ready = Promise.race([Promise.all([doc.fonts.ready, photo ? photo.decode().catch(() => { }) : 0]), nap(900)]);
const SOFT = window.__LOAD__?.quiet ? window.__LOAD__ : null, LOAD = SOFT ? null : window.__LOAD__ || null;   /* 載入圓環（turn/load.js，2027-01-01）：海畫好了水面才打開，文章跟著進場 */
const start = async () => { await ready; await frame(); if (SOFT) await TURN?.gate?.(); measure(); flag(ui, 'is-read', y > H * .3); if (LOAD) return; body.classList.add('is-in'); ui.classList.remove('is-wait'); if (SOFT) { html.classList.add('in-pic'); SOFT.rest(); TURN?.parts ? TURN.parts({ top: .1, nav: .6, rail: .85, tele: 1.1, foot: 1.35 }, 2.4) : html.classList.add('is-all'); } else html.classList.add('in-pic'); }; start();
if (TURN && !LOAD && !SOFT) { if (TURN.tune) TURN.tune.still = 900; ready.then(frame).then(() => TURN.ready()); }
window.__TURN_PAGE__ = { enter() { if (SOFT) { body.classList.add('is-in'); } if (LOAD) { html.classList.add('in-pic'); body.classList.add('is-in'); ui.classList.remove('is-wait'); } } }; addEventListener('pageshow', e => { if (e.persisted) { y = scrollY; paint(); A.wake?.(); } });

/* ---------- 背景那片海 ---------- */
const small = innerWidth <= 760 || innerHeight <= 480 || innerHeight > innerWidth * 1.05, Q = new URLSearchParams(location.search).get('sea'), live = Q === 'live' || Q !== 'pic' && !small && !reduced && !navigator.connection?.saveData;
(async () => { await ready; if (!live) { if (!LOAD && !SOFT) await nap(came ? 500 : 60); if (SOFT) await nap(4300 - Math.min(4300, performance.now())); $('water').classList.add('is-pic'); return; } if (LOAD) LOAD.step(.4); else { await nap(window.__TURN_GATE__ ? 0 : SOFT ? 1500 : came ? 900 : 500); await new Promise(r => window.requestIdleCallback ? requestIdleCallback(r, { timeout: 1200 }) : r()); } try { await (await import('./article-sea.js?v=calm-1')).start(A); } catch (e) { console.warn('海沒有載到，改用圖片：', e?.message || e); $('water').classList.add('is-pic'); } })().then(frame).then(() => { LOAD?.step(.9); return LOAD?.up && (async () => { const H = document.documentElement, B = document.body, U = document.getElementById('ui'), t = () => new Promise(r => { const k = setTimeout(r, 90); requestAnimationFrame(() => { clearTimeout(k); r(); }); }); H.classList.add('is-try'); U.classList.remove('is-wait'); B.classList.add('is-in'); await t(); await t(); await t(); U.classList.add('is-wait'); B.classList.remove('is-in'); await t(); H.classList.remove('is-try'); await t(); })(); }).then(async () => { LOAD?.done(); if (!SOFT) return; if (A.sea) { $('stage').style.transition = 'none'; window.__TURN_PUSH__?.($('stage')); } await frame(); await frame(); TURN ? TURN.ready() : SOFT.done(); });      /* 無縫：海在圖的後面畫好了，圖才化開 */   /* 字、圖、按鈕先在圓環後面畫過一次，進場那一格才不會頓 */
