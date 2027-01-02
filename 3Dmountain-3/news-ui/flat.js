/* 2027-01-02 無縫換頁：換頁過來時標題先進場，卡片、介面再依序出來；圖一直推近，等活的海畫好才化開；直接打開、重新整理照舊有圓環 */
/* 最新消息 · 手機版的輪播（2026-12-31）。頁面上的 <ul id="focus"> 直接左右滑（瀏覽器自己的捲動，跟手、不佔程式），頭尾接成一圈，
   放著會自己換下一則，手一碰就停。字和照片不等 3D；背景先是海的照片，閒下來才換成同一片活的海（article-sea.js）。 */
const F = window.FI_NEWS, { $, NEWS, reduced, mod } = F, N = NEWS.length, doc = document, body = doc.body, track = $('focus'), veil = $('words'), TURN = window.__TURN__, came = !!window.__TURN_IN__;
const frame = () => new Promise(r => requestAnimationFrame(r)), nap = ms => new Promise(r => setTimeout(r, ms)), real = [...track.children].slice(0, N);
F.state.opened = true; $('loader')?.remove(); veil.replaceChildren(); for (const li of real) { li.dataset.on = ''; li.querySelector('img').loading = 'eager'; }

/* ---------- 頭尾各接兩張一樣的，滑過頭時悄悄換回真的那一張 ---------- */
const loop = N > 2, twin = li => { const c = li.cloneNode(true); c.setAttribute('aria-hidden', 'true'); for (const a of c.querySelectorAll('a')) a.tabIndex = -1; return c; };
if (loop) { track.prepend(twin(real[N - 2]), twin(real[N - 1])); track.append(twin(real[0]), twin(real[1])); }
const dots = N > 1 ? Object.assign(doc.createElement('div'), { className: 'dots', innerHTML: NEWS.map((n, i) => `<button type="button" data-k="${i}"><i></i></button>`).join('') }) : null; if (dots) { [...dots.children].forEach((b, i) => b.setAttribute('aria-label', `第 ${i + 1} 則：${NEWS[i].title}`)); $('acts').before(dots); }

let base = 0, gap = 1, now = -1, aim = 0, busy = false, touch = false, rest = 0, auto = false, quiet = 0;
const idx = () => Math.round((track.scrollLeft - base) / gap), put = i => { track.scrollLeft = base + i * gap; };
const mark = k => { if (k === now) return; now = k; $('say').setAttribute('aria-live', auto ? 'off' : 'polite'); F.index(k); if (dots) [...dots.children].forEach((b, i) => { if (i === k) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); }); };
const measure = () => { if (!N) return; const a = real[0]; base = a.offsetLeft - (track.clientWidth - a.offsetWidth) / 2; gap = N > 1 ? real[1].offsetLeft - a.offsetLeft : 1; put(Math.max(0, now)); aim = Math.max(0, now); };
const home = () => { busy = false; auto = false; if (touch) return; const i = idx(), k = mod(i, N); if (i !== k) put(k); aim = k; mark(k); };   /* 停下來以後才換回真的那一張 */
track.addEventListener('scroll', () => { clearTimeout(rest); rest = setTimeout(home, 140); busy = true; mark(mod(idx(), N)); }, { passive: true });
function move(s, own) {
  if (N < 2 || !s) return; auto = !!own; if (!busy) aim = idx(); if (!loop) aim = Math.min(N - 1, Math.max(0, aim + s)); else { if (aim + s > N) { track.scrollLeft -= N * gap; aim -= N; } else if (aim + s < -1) { track.scrollLeft += N * gap; aim += N; } aim += s; }
  busy = true; track.scrollTo({ left: base + aim * gap, behavior: reduced ? 'auto' : 'smooth' }); clearTimeout(rest); rest = setTimeout(home, 900);
}
const go = k => { let s = k - mod(busy ? aim : idx(), N); if (loop) { if (s > N / 2) s -= N; if (s < -N / 2) s += N; } move(s); };

/* ---------- 自己換下一則：每 5.5 秒；碰過以後等 9 秒 ---------- */
const hold = (ms = 9000) => { quiet = performance.now() + ms; };
for (const k of ['touchstart', 'pointerdown', 'focusin', 'wheel']) $('hero').addEventListener(k, () => hold(), { passive: true });
track.addEventListener('touchstart', () => { touch = true; auto = false; }, { passive: true }); for (const k of ['touchend', 'touchcancel']) addEventListener(k, () => { if (touch) { touch = false; hold(); clearTimeout(rest); rest = setTimeout(home, 180); } }, { passive: true });
if (loop && !reduced) setInterval(() => { const t = performance.now(); if (t < quiet || busy || touch || doc.hidden || F.state.menu || F.isOpen() || A.y > track.offsetTop + track.offsetHeight * .6 || $('acts').contains(doc.activeElement)) return; hold(5500); move(1, true); }, 500);
hold(6500);

/* ---------- 往下捲：背景沉下去 ---------- */
const A = { $, reduced, tier: 'low', dpr: 2, most: 1.6e6, mouse: 0, y: scrollY, words: $('head'), picture: track, wake: null, get menu() { return F.state.menu; } };
let due = 0; const sink = () => { due = 0; A.y = scrollY; veil.style.opacity = (Math.min(1, Math.max(0, A.y - 40) / (innerHeight * .55)) * .8).toFixed(3); A.wake?.(); };
addEventListener('scroll', () => { due ||= requestAnimationFrame(sink); }, { passive: true });
F.drive = { go, move, open() { }, shut() { }, wake() { A.wake?.(); }, moving: () => busy };

/* ---------- 進場 ---------- */
measure(); if (N) { auto = true; mark(0); auto = false; } sink(); let rz = 0, wide = innerWidth; addEventListener('resize', () => { if (innerWidth === wide) return; wide = innerWidth; clearTimeout(rz); rz = setTimeout(measure, 80); });
const photo = real[0]?.querySelector('img'), ready = Promise.race([Promise.all([F.type, photo ? photo.decode().catch(() => { }) : 0]), nap(900)]);
const SOFT = window.__LOAD__?.quiet ? window.__LOAD__ : null, LOAD = SOFT ? null : window.__LOAD__ || null, enter = () => { F.words(); F.controls(); F.begin(); hold(6500); };   /* 有載入圓環（turn/load.js，2027-01-01）：海也先畫好，水面打開時字和按鈕才進場 */
/* 無縫：標題由 turn.js 先叫進來（ui.js）；照片解好了卡片浮上來，介面一次一個。圖留著慢慢推近，海畫好了（或 4.3 秒後推到底了）才化開，看不出換手 */
if (SOFT) { const H = document.documentElement; document.fonts.ready.then(() => { F.resize(); measure(); }); H.classList.add('in-top'); ready.then(frame).then(() => { F.words(); F.controls(); F.resize(); measure(); H.classList.add('in-pic'); F.begin(); hold(6500); SOFT.rest(); TURN?.parts ? TURN.parts({ nav: .55, rail: .8, tele: 1, foot: 1.2 }, 2.4) : H.classList.add('is-all'); });
  nap(0).then(() => Promise.all([ready, Promise.race([sea.then(() => F.sea ? window.__TURN_PUSH__?.($('stage')) : nap(4300)), nap(9000)])])).then(frame).then(frame).then(() => { if (F.sea) { $('stage').style.transition = 'none'; } TURN?.ready(); }); }
else if (!LOAD) ready.then(frame).then(() => { F.words(); F.controls(); F.resize(); F.begin(); hold(6500); if (TURN) { if (TURN.tune) TURN.tune.still = 520; requestAnimationFrame(() => TURN.ready()); } });
if (!SOFT) window.__TURN_PAGE__ = { enter() { if (LOAD) { window.__TURN_PAGE__.enter = () => { }; enter(); } } }; addEventListener('pageshow', e => { if (e.persisted) { sink(); hold(); } });

/* ---------- 活的海：頁面閒下來才去拿；省流量、減少動態、沒有 3D 時留在照片 ---------- */
const sea = (!reduced && !navigator.connection?.saveData && window.WebGL2RenderingContext) ? ready.then(() => LOAD ? LOAD.step(.35) : nap(SOFT ? 1500 : came ? 900 : 700).then(() => new Promise(r => window.requestIdleCallback ? requestIdleCallback(r, { timeout: 1500 }) : r()))).then(() => import('./article-sea.js?v=6defb368b').then(m => { LOAD?.step(.55); return m; })).then(m => m.start(A)).then(() => { F.sea = A; }).catch(e => console.warn('海沒有載到，留在照片：', e?.message || e)) : ready;
if (LOAD) Promise.race([sea, nap(6000)]).then(() => { LOAD.step(.9); F.resize(); measure(); return LOAD.up && (async () => { const H = document.documentElement, B = document.body, U = document.getElementById('ui'), t = () => new Promise(r => { const k = setTimeout(r, 90); requestAnimationFrame(() => { clearTimeout(k); r(); }); }); H.classList.add('is-try'); U.classList.remove('is-wait'); B.classList.add('is-in'); await t(); await t(); await t(); U.classList.add('is-wait'); B.classList.remove('is-in'); await t(); H.classList.remove('is-try'); await t(); })(); }).then(() => LOAD.done());   /* 字、圖、按鈕先在圓環後面畫過一次，進場那一格才不會頓 */
