/* 2027-01-02 無縫換頁：換頁過來時標題先進場，介面輪到了才出來；整頁先走一遍的準備排到進場以後；直接打開、重新整理照舊有圓環 */
/* news-v2 · 頁面本身（2026-12-29）：讀消息、列表的分類和頁碼、文章視窗、上面那條、左右兩側、選單、載入圓環、回首頁。
   不需要 3D，先執行；3D 沒載到時頁面一樣能用。stage.js（3D 輪播）從 window.FI_NEWS 拿資料，並把操作放進 FI_NEWS.drive。
   每一格會叫的只有 flow()，裡面只寫 transform，不讀版面。 */
window.FI_NEWS = (() => {
const doc = document, html = doc.documentElement, body = doc.body, $ = id => doc.getElementById(id), ui = $('ui'), q = (s, r = ui) => r.querySelector(s), qa = (s, r = ui) => [...r.querySelectorAll(s)];
const mod = (a, n) => ((a % n) + n) % n, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mq = s => matchMedia(s).matches, two = n => String(n).padStart(2, '0');
const mm = matchMedia('(max-width: 760px), (max-height: 480px)'), reduced = mq('(prefers-reduced-motion: reduce)'), fine = mq('(hover: hover) and (pointer: fine)'), nap = ms => new Promise(r => setTimeout(r, ms)), frame = () => new Promise(r => requestAnimationFrame(r));
const F = { $, mod, clamp, reduced, fine, flat: html.classList.contains('is-flat') /* 手機：一般輪播，見 flat.js */, drive: null, state: { menu: false, list: false, opened: false } };

/* ---------- 讀消息 ---------- */
const EN = { company: 'COMPANY NEWS', insight: 'INSIGHTS', event: 'EVENTS', press: 'PRESS' };   /* 分類的英文；後台可以在 #cats 的連結加 data-en 蓋過 */
const enOf = cat => q(`#cats a[data-cat="${CSS.escape(cat)}"]`, doc)?.dataset.en || EN[cat] || 'LATEST NEWS';
const readItem = li => {
  const a = li.querySelector('a'), txt = s => (li.querySelector(s)?.textContent || '').trim(), href = a?.getAttribute('href') || '#';
  return { li, cat: li.dataset.cat || '', c: txt('.c'), date: txt('time'), title: txt('.t'), lead: txt('.s'), body: li.querySelector('.b'), img: li.querySelector('img')?.getAttribute('src') || '', href: /^#/.test(href) ? '' : a.href };
};
const FOCUS_MAX = 5;                                                   /* 焦點最多幾則 */
const NEWS = F.NEWS = qa('#focus > li', doc).slice(0, FOCUS_MAX).map(readItem), N = NEWS.length;
if (N < 2) body.classList.add(N ? 'one-focus' : 'no-focus');           /* 1 則：沒有上下一則；0 則：上面只留標題，直接接列表 */

/* ---------- 左邊細軸、中間膠囊、右邊刻度：都是「第幾則焦點」 ---------- */
const railIn = q('.v5-rail-in'), railFill = q('.v5-rail-fill'), topNav = $('cap'), topNo = q('.v5-top-no'), topZh = q('.v5-top-zh'), topEn = q('.v5-top-en'), topBar = q('.v5-top-bar > i');
const tele = $('tele'), arc = q('.v5-tele-ring .fg'), cur = q('.v5-tele-cur'), teleEn = q('.v5-tele-en'), prog = q('.v5-tele-prog'), reticle = q('.v5-tele-reticle'), line = q('.v5-tele-line'), flowNum = q('.v5-flow-num'), say = $('say'), turns = [...doc.querySelectorAll('[data-turn]')];
q('.v5-rail').style.setProperty('--n', Math.max(1, N)); q('.v5-tele-tot').textContent = '/ ' + two(Math.max(1, N));
q('.v5-rail-list').innerHTML = NEWS.map((n, i) => `<li><button type="button" class="v5-node" data-k="${i}"><span class="v5-gem" aria-hidden="true"><i class="v5-dot-ring"></i><i class="v5-tick"></i></span><b class="v5-no">${two(i + 1)}</b><span class="v5-zh"></span></button></li>`).join('');
q('.v5-tele-ticks').innerHTML = NEWS.map((n, i) => `<button type="button" class="v5-tele-tick" data-k="${i}" style="--t:${N > 1 ? i * 100 / (N - 1) : 0}%"></button>`).join('');
const nodes = qa('.v5-node'), ticks = qa('.v5-tele-tick');
NEWS.forEach((n, i) => { nodes[i].querySelector('.v5-zh').textContent = n.c || two(i + 1); for (const b of [nodes[i], ticks[i]]) b.setAttribute('aria-label', `第 ${i + 1} 則：${n.title}`); });
let flowP = -1, teleH = 206, lastFlow = -1, pct = -1, flowAt = 0, now = -1, swapT = 0;
const cart = doc.createElement('div'); cart.className = 'v5-cart'; reticle.before(cart); cart.append(reticle);   /* 玻璃珠外面包一層，動外層：玻璃本身的樣式不用每一格重算 */
const slide = (top, p) => { topBar.style.transform = `scaleX(${top.toFixed(4)})`; railFill.style.transform = prog.style.transform = `scaleY(${p.toFixed(4)})`; cart.style.transform = `translate3d(0,${(p * teleH).toFixed(2)}px,0)`; }; let arcAt = -1, wayAt = -1;
F.measure = () => { teleH = line.offsetHeight || 206; const v = lastFlow; lastFlow = wayAt = arcAt = -1; if (v >= 0) F.flow(v); };
/* v：輪播走到哪裡（0 … N-1，可以是小數；從最後一則繞回第一則時是 N-1 … N） */
F.flow = v => {
  const same = Math.abs(v - lastFlow) < .0004; if (same && wayAt === arcAt && wayAt === flowP) return; if (!same) lastFlow = v; else v = lastFlow; if (N < 2) return;
  const w = mod(v, N), L = N - 1, e = w <= L ? w / L : 1 - (w - L), p = clamp(e), top = clamp((p * L + .85) / (L + .85), .16, 1);
  flowP = p; if (same ? wayAt !== p : Math.abs(p - wayAt) * teleH >= .25) { wayAt = p; slide(top, p); } if (same ? arcAt !== p : Math.abs(p - arcAt) >= .004) { arcAt = p; arc.style.strokeDashoffset = (100 - Math.max(4, p * 100)).toFixed(2); }   /* 走不到四分之一點先不寫，停下來那一格補到準 */
  const n = Math.round(p * 100), t = performance.now(); if (n !== pct && (t - flowAt > 70 || p === 0 || p === 1 || Math.abs(w - Math.round(w)) < .004)) { flowAt = t; pct = n; if (flowNum.firstChild) flowNum.firstChild.nodeValue = n; else flowNum.textContent = n; }
};
F.index = (k, first) => {
  if (k === now || !N) return; now = k; const n = NEWS[k], no = two(k + 1), en = enOf(n.cat);
  railIn.style.setProperty('--sec', k); topNo.textContent = cur.textContent = no; topZh.textContent = n.c || n.title; topEn.textContent = teleEn.textContent = en;
  for (const set of [nodes, ticks]) set.forEach((b, i) => { if (i === k) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); b.classList.toggle('is-past', i < k); });
  for (const b of turns) b.disabled = N < 3 && (+b.dataset.turn < 0 ? k === 0 : k === N - 1);
  if (first) { if (N < 2) topBar.style.transform = 'none'; return; }
  say.textContent = `第 ${k + 1} 則，${n.title}`;
  clearTimeout(swapT); for (const e of [topNav, tele]) { e.classList.remove('is-swap'); e.getAnimations?.(); } requestAnimationFrame(() => { for (const e of [topNav, tele]) e.classList.add('is-swap'); swapT = setTimeout(() => { for (const e of [topNav, tele]) e.classList.remove('is-swap'); }, 460); });
};

/* ---------- 打開一則 ---------- */
const sheet = $('sheet'), pane = $('sPane'), text = q('.sheet-text', doc), pic = $('sImg'); let lastFocus = null, from = null, closing = 0;
const isOpen = F.isOpen = () => sheet.classList.contains('is-open');
F.picRect = () => { const r = $('sPic').getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
let filled = null; const fill = n => { if (filled === n) return; filled = n;
  $('sMeta').textContent = [n.date, n.c].filter(Boolean).join('　'); $('sTitle').textContent = n.title; $('sLead').textContent = n.lead;
  const box = $('sBody'); box.replaceChildren(...(n.body ? n.body.cloneNode(true).childNodes : [])); box.classList.toggle('is-plain', !box.firstElementChild); };   /* 後台怎麼寫就怎麼放：段落、圖片、連結 */
function openSheet(n, thumb) {
  const k = NEWS.indexOf(n), slab = k >= 0 && !!F.drive && !F.flat && !F.state.list && !thumb;
  fill(n);
  clearTimeout(closing); lastFocus = doc.activeElement;
  text.scrollTop = 0; sheet.classList.toggle('is-slab', slab); html.classList.toggle('is-over-list', !slab); html.classList.add('is-reading'); ui.classList.add('is-read');
  sheet.classList.add('is-open'); sheet.setAttribute('aria-hidden', 'false'); 
  requestAnimationFrame(() => requestAnimationFrame(() => { if (!isOpen()) return; $('page').inert = true; $('close').focus({ preventScroll: true }); requestAnimationFrame(() => { if (isOpen()) html.classList.toggle('is-locked', innerWidth === html.clientWidth); }); }));   /* 分幾格做，慢的電腦才不會頓一下。Windows 真的捲軸留著：拿掉會整頁移動 */
  if (slab) { from = null; F.drive.open(k); }
  else {
    pic.src = n.img || 'images/news/sea.webp'; pic.style.opacity = 1; from = thumb || null; const a = from?.getBoundingClientRect(), b = $('sPic').getBoundingClientRect();
    if (a && a.width && !reduced) pic.animate([{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px) scale(${a.width / b.width},${a.height / b.height})`, opacity: 1 }, { transform: 'none', opacity: 1 }], { duration: 950, easing: 'cubic-bezier(.22,.9,.2,1)' });
    else pic.animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 600, easing: 'ease-out' });
  }
  F.drive?.wake?.();
}
function closeSheet() {
  if (!isOpen()) return; const slab = sheet.classList.contains('is-slab'); sheet.classList.remove('is-open'); sheet.setAttribute('aria-hidden', 'true'); html.classList.remove('is-locked', 'is-reading'); ui.classList.remove('is-read'); $('page').inert = false; lastFocus?.focus?.({ preventScroll: true });
  if (slab) F.drive?.shut(); else { const a = from?.getBoundingClientRect(), b = $('sPic').getBoundingClientRect(); if (a && a.width && a.bottom > 0 && a.top < innerHeight && !reduced) pic.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${a.left - b.left}px,${a.top - b.top}px) scale(${a.width / b.width},${a.height / b.height})`, opacity: 1 }], { duration: 480, easing: 'cubic-bezier(.4,0,.2,1)' }); pic.style.opacity = 0; }
  closing = setTimeout(() => { html.classList.remove('is-over-list'); sheet.classList.remove('is-slab'); }, 520); F.drive?.wake?.();
}
Object.assign(F, { openSheet, closeSheet });
/* 有自己網址的消息：用網站的換頁轉場過去；沒有的在這裡打開 */
F.visit = (n, x, y, thumb) => { if (!n.href) return openSheet(n, thumb); if (window.__TURN__?.go && new URL(n.href).origin === location.origin) window.__TURN__.go(n.href, { x, y }); else location.href = n.href; };
const reader = () => text.scrollHeight > text.clientHeight + 1 ? text : null;
sheet.addEventListener('wheel', e => { if (e.ctrlKey || text.contains(e.target) && reader()) return; e.preventDefault(); reader()?.scrollBy(0, e.deltaMode ? e.deltaY * 32 : e.deltaY); }, { passive: false });
addEventListener('keydown', e => { const k = { ArrowDown: 60, ArrowUp: -60, PageDown: .85, PageUp: -.85, ' ': .85, Home: -1e5, End: 1e5 }[e.key]; if (!isOpen() || F.state.menu || k === undefined || (e.key === ' ' && e.target.closest?.('button, a'))) return; e.preventDefault(); const r = reader(); r?.scrollBy({ top: Math.abs(k) < 1 ? k * r.clientHeight : k, behavior: 'smooth' }); });
$('close').onclick = closeSheet; sheet.addEventListener('click', e => { if (e.target === sheet || e.target === $('sPic')) closeSheet(); });

/* ---------- 列表。有 data-client 時由網頁自己篩選、分頁（示意用）；拿掉後就是一般連結 ---------- */
const rows = $('rows'), items = [...rows.children].map(readItem), all = NEWS.concat(items), CLIENT = 'client' in rows.dataset, PER = +rows.dataset.per || 8;
for (const box of [$('focus'), rows]) box.addEventListener('click', e => { const li = e.target.closest('li'), n = li && all.find(k => k.li === li); if (!n || n.href) return; e.preventDefault(); openSheet(n, li.querySelector('img')); });
const seen = new IntersectionObserver(es => { let k = 0; for (const e of es) if (e.isIntersecting) { const s = e.target; s.style.setProperty('--d', Math.min(5, k++)); s.classList.add('is-seen'); seen.unobserve(s); setTimeout(() => s.style.setProperty('--d', 0), 1500); } }, { rootMargin: '0px 0px -5% 0px' });
items.forEach(n => seen.observe(n.li));
const asked = new URLSearchParams(location.search); let cat = [...$('cats').children].some(a => a.dataset.cat === asked.get('cat')) ? asked.get('cat') : '', page = +asked.get('page') || 1;
function show() {
  const some = items.filter(n => !cat || n.cat === cat), pages = Math.max(1, Math.ceil(some.length / PER)); page = Math.min(pages, Math.max(1, page));
  const on = new Set(some.slice((page - 1) * PER, page * PER)); items.forEach(n => { n.li.hidden = !on.has(n); }); $('none').hidden = some.length > 0;
  for (const a of $('cats').children) if (a.dataset.cat === cat) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
  const P = $('pages'), arrow = [P.firstElementChild, P.lastElementChild]; P.parentElement.hidden = pages < 2;
  P.replaceChildren(arrow[0], ...Array.from({ length: pages }, (_, i) => { const a = doc.createElement('a'); a.href = `?cat=${cat}&page=${i + 1}#all`; a.textContent = i + 1; a.dataset.page = i + 1; if (i + 1 === page) a.setAttribute('aria-current', 'page'); return a; }), arrow[1]);
  arrow[0].dataset.page = page - 1; arrow[1].dataset.page = page + 1; arrow[0].setAttribute('aria-disabled', String(page <= 1)); arrow[1].setAttribute('aria-disabled', String(page >= pages));
}
if (CLIENT) {
  show(); const plainClick = e => !(e.ctrlKey || e.metaKey || e.shiftKey);
  const swap = fn => { rows.classList.add('is-off'); setTimeout(() => { fn(); show(); rows.classList.remove('is-off'); }, 180); };
  $('cats').addEventListener('click', e => { const a = e.target.closest('a'); if (!a || !plainClick(e)) return; e.preventDefault(); if (a.dataset.cat === cat) return; a.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); swap(() => { cat = a.dataset.cat; page = 1; }); });
  $('pages').addEventListener('click', e => { const a = e.target.closest('a'); if (!a || !plainClick(e)) return; e.preventDefault(); const p = +a.dataset.page; if (a.getAttribute('aria-disabled') === 'true' || p === page) return; swap(() => { page = p; }); glide(listTop()); });
}

/* ---------- 慢慢捲到一個地方；滾輪、按鍵、手指一動就交還給人 ---------- */
let ride = 0; F.riding = () => ride;
const listTop = F.listTop = () => { const a = $('all'), h = a.firstElementChild; return Math.round(a.offsetTop + Math.max(0, h.offsetTop - (innerWidth > 760 ? 154 : 108))); };
function glide(y, ms = 1150) {
  cancelAnimationFrame(ride); const a = scrollY, t0 = performance.now(); y = Math.max(0, Math.min(y, html.scrollHeight - innerHeight)); if (reduced || Math.abs(y - a) < 2) { scrollTo(0, y); ride = 0; return; }
  const f = t => { const k = Math.min(1, (t - t0) / ms), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; scrollTo(0, a + (y - a) * e); ride = k < 1 ? requestAnimationFrame(f) : 0; }; ride = requestAnimationFrame(f);
}
F.glide = glide; const halt = () => { cancelAnimationFrame(ride); ride = 0; };
for (const k of ['touchstart', 'pointerdown', 'keydown']) addEventListener(k, halt, { passive: true });

/* 捲動：上面那條往下讀時讓開、往回捲再出來；兩側在列表收起來 */
let lastY = scrollY, heroH = 1; const flag = (n, c, v) => { const k = '$' + c; if (n[k] !== v) { n[k] = v; n.classList.toggle(c, v); } };
const onScroll = () => { const y = scrollY, list = N > 0 && y > heroH * .32 || !N && y > 60; F.state.list = list; flag(ui, 'is-list', list); if (Math.abs(y - lastY) > 6) { flag(ui, 'is-away', list && y > lastY && !ride && y > heroH * .9); lastY = y; } };
F.resize = () => { heroH = $('hero').offsetHeight; F.heroH = heroH; F.measure(); onScroll(); }; addEventListener('scroll', onScroll, { passive: true });

/* ---------- 首頁：從哪一頁來就回哪一頁 ---------- */
{ const here = location.pathname.replace(/[^/]*$/, ''); let home = html.dataset.home || 'index.html';
  try { const r = new URL(doc.referrer); if (r.origin === location.origin && r.pathname.replace(/[^/]*$/, '') === here && /\/(index[^/]*\.html)?$/.test(r.pathname)) home = r.pathname.split('/').pop() || home; } catch { }
  $('home').href = home; for (const a of doc.querySelectorAll('a[data-home]')) a.href = home + a.dataset.home; }
addEventListener('click', e => {
  if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; const a = e.target.closest?.('a[data-home], a[data-here], #toHero'); if (!a) return; e.preventDefault(); e.stopImmediatePropagation();
  if (a.dataset.home) { const r = a.getBoundingClientRect(); if (window.__TURN__?.go) window.__TURN__.go(a.href, { x: r.x + r.width / 2, y: r.y + r.height / 2 }); else location.href = a.href; return; }
  menu(false); closeSheet(); glide(0);
}, true);

/* ---------- 選單：和首頁同一個水底（index-v4/ui/deep.js），借用開場那張畫布 ---------- */
const burger = $('burger'), nav = $('cm-menu'), glow = q('.cm-glow'), G = { x: 0, y: 0, tx: 0, ty: 0 }; let deep = null, veil = false, veilT = 0;
const jobs = new Set; let raf = 0, was = 0; const near = (dt, rate) => 1 - Math.exp(-dt * rate / 1000);
const spin = t => { const dt = clamp(t - was, 0, 50); was = t; raf = 0; for (const j of jobs) if (!j(dt)) jobs.delete(j); if (jobs.size) raf = requestAnimationFrame(spin); }, run = j => { jobs.add(j); if (!raf) { was = performance.now(); raf = requestAnimationFrame(spin); } };
const drift = dt => { const k = near(dt, 3); G.x += (G.tx - G.x) * k; G.y += (G.ty - G.y) * k; glow.style.transform = `translate3d(${G.x.toFixed(1)}px,${G.y.toFixed(1)}px,0)`; return F.state.menu && Math.abs(G.tx - G.x) + Math.abs(G.ty - G.y) > .6; };
const at = () => { const r = burger.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
const lift = () => new Promise(r => { clearTimeout(veilT); if (!veil) return r(); veil = false; ui.classList.remove('is-veil'); deep.close(...at(), 600, r); });
function menu(v) {
  if (v === F.state.menu) return; F.state.menu = v;
  if (v) { ui.classList.remove('is-veil', 'is-away'); veil = !!deep?.open(...at(), 720); nav.classList.toggle('is-deep', veil); if (!veil) { G.x = innerWidth * .9; G.y = 40; G.tx = innerWidth * .62; G.ty = innerHeight * .4; run(drift); } } else if (veil) lift();
  ui.classList.toggle('is-menu', v); burger.setAttribute('aria-expanded', v); burger.setAttribute('aria-label', v ? '關閉選單' : '選單'); $('page').inert = v || isOpen(); sheet.inert = v; F.drive?.wake?.();
}
F.menu = menu; burger.addEventListener('click', e => { menu(!F.state.menu); if (F.state.menu && !e.detail) nav.querySelector('ol a').focus(); if (e.detail) burger.blur(); });
nav.addEventListener('click', e => { if (!e.target.closest('a,button')) menu(false); });
nav.addEventListener('pointermove', e => { if (veil) deep.move(e.clientX, e.clientY); else if (fine) { G.tx = e.clientX; G.ty = e.clientY; run(drift); } }, { passive: true });
nav.addEventListener('pointerdown', e => { if (veil) deep.drop(e.clientX, e.clientY); }, { passive: true });
nav.addEventListener('wheel', e => { if (nav.scrollHeight <= nav.clientHeight) e.preventDefault(); e.stopPropagation(); }, { passive: false });
addEventListener('keydown', e => {
  if (!F.state.menu || e.ctrlKey || e.metaKey || e.altKey) return; const done = () => { e.preventDefault(); e.stopImmediatePropagation(); };
  if (e.key === 'Escape') { menu(false); burger.focus(); return done(); }
  const d = e.key === 'Tab' ? e.shiftKey ? -1 : 1 : { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d) { const A = [burger, ...nav.querySelectorAll('button,a[href]')].filter(n => n.getClientRects().length), i = A.indexOf(doc.activeElement); A[i < 0 ? d > 0 ? 1 : A.length - 1 : (i + d + A.length) % A.length].focus(); return done(); }
  if (e.key !== 'Enter' && e.key !== ' ') e.stopImmediatePropagation();
}, true);

/* 開場那張畫布（和首頁同一支 water-edge.js）：先開好，3D 的畫布在它後面 */
F.edge = null;
const edgeLoad = () => import('../index-v4/end/water-edge.js').then(async m => { F.edge = m.createWaterEdge({ host: body, exitPicture: 'images/news/sea.webp', zIndex: 15 }); await F.edge.ready; return F.edge; }).catch(e => { console.warn('水面開口：', e?.message || e); return null; });
F.edgeReady = reduced || F.flat || window.__LOAD__ ? Promise.resolve(null) : edgeLoad();   /* 手機沒有開場，不用這張。有載入圓環的（turn/load.js）開場是圓環自己打開的，也用不到：少開一張畫布，最新消息打開快一點；選單的水底自己開一張一樣大的（2027-01-02） */
const begun = new Promise(r => { F.begin = r; });
/* 開場後趁空檔，把每一則文章的字先排一次：第一次打開才不會頓 */
begun.then(() => F.quiet && nap(3400)).then(async () => { for (const n of [...NEWS.slice(1), ...NEWS.slice(0, 1)]) { await calm(); await F.still?.(); await nap(260); if (isOpen() || F.gaveUp || F.flat) return; fill(n); void text.scrollHeight; } });
const calm = async () => { do await nap(F.state.menu ? 30 : 120); while (doc.hidden || F.drive?.moving?.()); };
/* 選單的岩石（和首頁同一份圖，0.26 MB）：要用到才拿。滑鼠往右上角走、手指碰到選單鈕、鍵盤走到，就開始 */
/* 選單的岩石先準備好（turn/rock.js，2027-01-02）：頁面開好、手停著就備 */
if (!reduced && !mq('(prefers-reduced-transparency: reduce)')) import('../turn/rock.js?v=1').then(async m => { const d = await m.rock({ nav, burger, on: () => F.state.menu, begun, busy: () => F.drive?.moving?.(), edge: F.edgeReady }); if (!d) return; deep = d; d.gone = () => { veil = false; ui.classList.remove('is-veil'); nav.classList.remove('is-deep'); }; if (F.state.menu && !veil) veil = m.late(d, nav, ...at()); }).catch(e => console.warn('選單的水底：', e?.message || e));

/* ---------- 配樂和水聲（和首頁同一支 index3/music/music.js，按了才拿、才開） ---------- */
{ const both = [$('sound'), $('hear')].filter(Boolean); let on = false, S = null; const press = async () => { on = !on; for (const b of both) b.setAttribute('aria-pressed', on); try { S ??= await import('../index3/music/music.js?v=3'); S.where('news'); await S.sound(on); } catch (e) { console.warn('水聲：', e?.message || e); } };
  for (const b of both) b.addEventListener('click', e => { press(); if (e.detail) b.blur(); }); }

/* ---------- 按鈕 ---------- */
doc.addEventListener('click', e => {
  const b = e.target.closest?.('[data-turn], [data-k], #open, #capMid'); if (!b || b.disabled || !N) return; const D = F.drive;
  if (b.dataset.turn) D?.move(+b.dataset.turn); else if (b.dataset.k) D?.go(+b.dataset.k); else { const r = b.getBoundingClientRect(); F.visit(NEWS[Math.max(0, now)], r.x + r.width / 2, r.y + r.height / 2); }
  if (e.detail) b.blur();
});

/* ---------- 滑鼠：玻璃裡的光、小圓圈 ---------- */
if (fine) {
  let lit = null, r = null; const box = !reduced && body.appendChild(Object.assign(doc.createElement('div'), { className: 'cm-cursor', innerHTML: '<i></i><i></i>' })), [ring, dot] = box ? box.children : [], C = { x: 0, y: 0, rx: 0, ry: 0, s: 1, to: 1, on: false }; if (box) box.setAttribute('aria-hidden', 'true');
  const trail = dt => { const k = near(dt, 14); C.rx += (C.x - C.rx) * k; C.ry += (C.y - C.ry) * k; C.s += (C.to - C.s) * k; ring.style.transform = `translate3d(${C.rx.toFixed(1)}px,${C.ry.toFixed(1)}px,0) scale(${C.s.toFixed(3)})`; return Math.abs(C.x - C.rx) + Math.abs(C.y - C.ry) > .3 || Math.abs(C.to - C.s) > .004; };
  F.cursor = s => { if (C.big !== s) { C.big = s; C.to = s; if (box && C.on) run(trail); } };
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return; const t = e.target.closest ? e.target : body, n = t.closest('[data-lit], .v4-glass');
    if (n !== lit) { lit?.classList.remove('is-lit'); lit = n; if (lit) { r = lit.getBoundingClientRect(); lit.classList.add('is-lit'); } }
    if (lit) { lit.style.setProperty('--x', Math.round(e.clientX - r.left) + 'px'); lit.style.setProperty('--y', Math.round(e.clientY - r.top) + 'px'); }
    if (!box) return; C.x = e.clientX; C.y = e.clientY; if (!C.on) { C.on = true; C.rx = C.x; C.ry = C.y; box.classList.add('is-on'); html.classList.add('cm-mouse'); }
    dot.style.transform = `translate3d(${C.x}px,${C.y}px,0)`; const hot = !!t.closest('a,button,input,label'); C.to = hot ? 1.5 : t.id === 'stage' && C.big || 1; flag(box, 'is-glass', hot && !!(n || t.closest('.cm-menu, .pill, .orb'))); run(trail);
  }, { passive: true });
  if (box) doc.addEventListener('mouseleave', () => { C.on = false; box.classList.remove('is-on'); });
}

/* ---------- 字型：樣式表不擋畫面；字到了標題才進場（最多等 0.6 秒）---------- */
F.typed = false; const glyphs = [...new Set((body.textContent.match(/[　-鿿＀-￯]/g) || []))].join('');
F.fonts = Promise.all([...[400, 500, 600].map(w => doc.fonts.load(w + ' 16px "Noto Sans TC"', glyphs)), doc.fonts.load('300 40px "DM Sans"', 'LATEST NEWS'), doc.fonts.load('500 20px "DM Sans"', 'NEWS'), doc.fonts.load('600 20px "DM Sans"', '0123'), doc.fonts.load('400 13px "RU Mono"', '2026.')]).catch(() => { });
F.type = Promise.race([F.fonts, nap(600)]).then(() => { F.typed = true; });
/* 從首頁轉場過來：底下已經是同一片水面，字和上面那條馬上進場，不等 3D */
F.words = () => { body.classList.add('is-in'); }; F.controls = () => { ui.classList.remove('is-wait'); };
const QUIET = F.quiet = !!window.__LOAD__?.quiet, LOAD = QUIET ? null : window.__LOAD__ || null, TURNED = !!window.__TURN_IN__ && !LOAD;   /* 有共用的載入圓環（turn/load.js，2027-01-01）：換頁過來的也在圓環後面把整頁走一遍 */
if (QUIET) { window.__TURN_PAGE__ = { enter() { F.words(); F.controls(); } }; } else if (TURNED) F.type.then(frame).then(() => { F.words(); F.controls(); });

/* ---------- 載入：數字走到 100 → 深藍從圓環中間張開一個洞 ---------- */
const loader = $('loader'), num = loader.querySelector('b'), ringA = loader.querySelector('.fg'), dial = loader.querySelector('svg.ring'), L = { v: 0, to: 0, n: -1 };
const loading = dt => { L.v += (L.to - L.v) * near(dt, L.to >= 1 ? 22 : 6); if (L.to - L.v < .004) L.v = L.to; const n = Math.round(L.v * 100); if (n !== L.n) { L.n = n; num.textContent = n; ringA.style.strokeDashoffset = 100 - n; } return L.v < L.to; };
F.load = k => { if (LOAD) return LOAD.step(clamp(k) * .97); L.to = Math.max(L.to, clamp(k)); if (!window.__TURN_IN__) run(loading); };
F.full = async () => { if (window.__TURN_IN__ || LOAD) return; F.load(1); const t = performance.now(); while (L.v < 1 && performance.now() - t < 700) await frame(); };
/* 載入畫面後面先把整頁真的走一遍（標題和按鈕、滑鼠圓圈、往下捲、列表、文章、選單），第一次出現才不會頓。
   載入那一片改成 99.7% 不透明：完全不透明的話，瀏覽器會整片跳過、什麼都沒準備到。換頁過來時底下已經看得到，只做看不見的那幾塊 */
const tick = () => new Promise(r => { const t = setTimeout(r, 90); requestAnimationFrame(() => { clearTimeout(t); r(); }); }), wait = async n => { while (n--) await tick(); };
const walk = async () => { F.resize();
  const faint = async g => { await F.still?.(); for (const n of g) n?.classList.add('is-warm'); await wait(3); for (const n of g) n?.classList.remove('is-warm'); await tick(); };
  const first = items.filter(n => !n.li.hidden).slice(0, 6).map(n => n.li.querySelector('img')).filter(Boolean); await Promise.race([Promise.allSettled(first.map(i => { i.loading = 'eager'; return i.decode(); })), nap(700)]);
  /* 毛玻璃的模糊在顯示卡裡分成幾種寬度，按鈕換個位置就可能用到另一種（第一次要 0.08 秒）：每一種先畫一小塊 */
  const prep = body.appendChild(doc.createElement('div')); prep.className = 'prep'; prep.setAttribute('aria-hidden', 'true'); prep.innerHTML = [.8, 1.6, 2.3, 2.9, 3.5, 3.95, 4.5, 5.5, 22].map(v => `<i style="backdrop-filter:blur(${v}px) saturate(110%) brightness(1.015)"></i>`).join('') + [55, 28, 3].map(v => `<svg viewBox="0 0 54 54" width="54" height="54" style="flex:none;transform:rotate(-90deg)"><circle cx="27" cy="27" r="26" pathLength="100" vector-effect="non-scaling-stroke" style="fill:none;stroke:url(#v5IosArc);stroke-width:1.35;stroke-linecap:round;stroke-dasharray:100;stroke-dashoffset:${v}"/></svg>`).join('');   /* 後面三個：右側圓環的弧線，第一次變長要 0.1 秒 */  const wiped = wait(3).then(() => prep.remove());
  if (N) { fill(NEWS[0]); void text.scrollHeight; await tick(); }
  if (TURNED) await wiped; await F.still?.();
  if (TURNED) {   /* 從首頁轉場過來：底下看得到，不能真的捲下去。列表用一份幾乎看不見的副本先畫一次 */
    const twin = $('all').cloneNode(true); twin.removeAttribute('id'); twin.inert = true; twin.setAttribute('aria-hidden', 'true'); for (const e of twin.querySelectorAll('[id]')) e.removeAttribute('id'); for (const e of twin.querySelectorAll('.row')) e.classList.add('is-seen'); twin.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;min-height:0;padding-top:16px;overflow:hidden;z-index:9;pointer-events:none;opacity:.004'; body.append(twin); await wait(4); twin.remove();
    for (const g of [[$('words')], [pane], [nav]]) await faint(g); return; }
  const y0 = scrollY, down = F.listTop(), box = body.querySelector('.cm-cursor'); loader.style.opacity = .997; html.classList.add('is-try'); ui.classList.remove('is-wait'); body.classList.add('is-in'); await wait(3);
  html.classList.add('is-half'); await wait(3); html.classList.remove('is-half'); box?.classList.add('is-on'); await wait(2); box?.classList.remove('is-on'); 
  for (const k of [.1, .3, .5, .66, .8, 1]) { scrollTo(0, down * k); await wait(2); if (k === .66 || k === 1) { html.classList.add('is-half'); await wait(2); html.classList.remove('is-half'); } }
  scrollTo(0, y0); await tick(); onScroll(); sheet.classList.add('is-open', 'is-slab'); nav.classList.add('is-warm'); await wait(2); html.classList.add('is-half'); await wait(2); html.classList.remove('is-half'); sheet.classList.remove('is-open', 'is-slab'); nav.classList.remove('is-warm'); await wiped;
  ui.classList.add('is-wait'); body.classList.remove('is-in'); await tick(); html.classList.remove('is-try'); loader.style.opacity = ''; await tick();
};
/* 走一遍：直接打開這一頁時，檔案還在下載就先走（步驟一樣，只是提早）；從首頁轉場過來，照舊等 3D 排好 */
F.walked = F.flat ? Promise.resolve() : TURNED ? null : Promise.race([F.fonts, nap(1500)]).then(walk).catch(e => console.warn('先走一遍：', e));
F.warm = async () => {
  if (!F.walked) return walk(); await F.walked; const first = $('words').firstElementChild; if (!first) return;   /* 正中那片玻璃上的字：排好位置以後才走得到 */
  loader.style.opacity = .997; html.classList.add('is-try', 'is-half'); first.classList.add('is-warm'); await wait(3); first.classList.remove('is-warm'); html.classList.remove('is-try', 'is-half'); loader.style.opacity = ''; await tick();
};
F.reveal = async begin => {   /* begin：玻璃開始進場 */
  if (F.state.opened) return; F.state.opened = true; const R = 74, W = innerWidth, H = innerHeight;
  if (LOAD) { window.__TURN_PAGE__ = { enter() { window.__TURN_PAGE__ = { enter() { } }; F.words(); F.controls(); begin(); F.begin(); loader.remove(); } }; LOAD.done(); return; }   /* 水面從圓環打開的時候，字、按鈕、玻璃一起進場 */
  if (window.__TURN_IN__) { F.words(); F.controls(); begin(); loader.remove(); F.begin(); return; }
  let k = -1, gone = false; const go = () => { if (!gone) { gone = true; begin(); } }; let done = false;
  try { done = !!F.edge && !reduced && await F.edge.open((t, r) => { if (!t) { loader.classList.add('is-open'); go(); } const o = 1 - clamp((r - 30) / 210); if (o !== k) { k = o; dial.style.transform = `rotate(-90deg) scale(${Math.max(1, (r + 14) / R).toFixed(3)})`; dial.style.opacity = o.toFixed(3); } if (r > H * .22) F.words(); if (r > Math.min(W * .4, H * .7)) F.controls(); }); } catch (e) { console.warn('水面開口：', e); }
  go(); if (!done) loader.classList.add('is-done'); F.words(); F.controls(); setTimeout(() => loader.remove(), done ? 0 : 1100); F.begin();
};

/* 3D 太久沒來（或這台電腦不能跑）：焦點改成一般圖片排開 */
F.plain = () => { if (F.drive) return; F.gaveUp = true; html.classList.add('is-all', 'in-pic'); if (N) html.classList.add('no-gl'); $('focus').querySelectorAll('img').forEach(i => { i.loading = 'eager'; }); loader.classList.add('is-done'); setTimeout(() => loader.remove(), 1100); F.words(); F.controls(); F.begin(); LOAD ? LOAD.done() : window.__TURN__?.ready?.(); };
setTimeout(() => { if (!F.state.opened) F.plain(); }, 14000);

/* 視窗跨過手機和電腦的界線：兩種輪播不同，重新開一次 */
if (!/[?&]flat=0/.test(location.search)) mm.addEventListener('change', () => { if (mm.matches !== F.flat) location.reload(); });
if (N) F.index(0, true); F.resize(); addEventListener('resize', () => { clearTimeout(F.rt); F.rt = setTimeout(F.resize, 120); });
return F;
})();
