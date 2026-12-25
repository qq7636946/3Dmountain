/* 山谷地圖・介面（2026-12-24）
   字、玻璃、白外框沿用首頁，數字寫在 ui.css。畫面上只有這幾樣：
     標題（全景）・地圖上的四個圓點・下面一排四個圓鈕・左邊滑進來的卡片・自動巡覽的小播放列・右上選單。
   main.js → 這裡：setLoad setReady show setStop place setHover setTour
   這裡 → main.js：on.go on.next on.prev on.centre on.hover on.tour
   每一格只搬 transform，而且差 0.1px 以上才寫；名字的寬度、卡片的位置只在開始、字型載好、視窗改變時量一次。
   名字平常只有一行中文；滑鼠移上去才變成一小塊牌子，多一行英文。 */
import { SITES, TITLES } from './data.js';
import { icon } from './icons.js';

const doc = document, root = doc.documentElement, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mq = q => { try { return matchMedia(q).matches; } catch { return false; } }, less = mq('(prefers-reduced-motion: reduce)'), mouse = mq('(hover: hover) and (pointer: fine)');

/* 可以調的數字 */
const T = {
  card: .55, back: .52,         /* 卡片在飛到一半多一點時滑進來；回全景時標題在一半回來（佔飛行時間）*/
  slide: 900,                   /* 卡片滑進來要多久（毫秒），停好才換成毛玻璃 */
  wave: .11,                    /* 圓點、圓鈕一個接一個出現，差幾秒 */
  names: .68,                   /* 回全景時，鏡頭快停了名字才出現（佔飛行時間）*/
  gap: 11, edge: 16,            /* 名字離圓點多遠、離畫面邊緣至少多少（px）*/
  drift: 8, rise: 2.5,          /* 滑鼠在卡片上：圖往反方向移一點、徽章跟著滑鼠浮起一點（px）。字和玻璃不動，才會一直清楚 */
  swipe: 54                     /* 手機：滑多遠算一次（px）*/
};
const ids = SITES.map(s => s.id), siteOf = id => SITES.find(s => s.id === id);
const lines = t => t.split(/(?<=，)/).map(v => `<span class="vm-l">${v.replace('，', '<i>，</i>')}</span>`).join('');            /* 只在逗號換行；行尾的逗號不佔位置，字才會真的置中 */
const two = en => `<span>${en[0]}</span> ${en[1]}`, short = zh => zh.replace(/^(.+與) (.+)$/, '<span class="vm-l">$1</span> <span class="vm-l">$2</span>');                  /* 手機上「未上市與 PRE-IPO」分兩行，才不會頂到邊 */

/* ---------- 內容 ---------- */
/* 每一格在動的是最外面那三個空的 vm-at（樣式只有一條，瀏覽器才算得快），圓盤、細線、亮點放在裡面不動 */
const mark = s => `<span class="vm-at"><i class="vm-stem" data-id="${s.id}"></i></span><span class="vm-at"><i class="vm-foot" data-id="${s.id}"></i></span><span class="vm-at"><button type="button" class="vm-mark" data-id="${s.id}" style="--d:${(s.i * T.wave).toFixed(2)}s" aria-label="${s.zh}"><span class="vm-name" aria-hidden="true"><b>${short(s.zh)}</b><small lang="en">${s.enLine}</small></span><span class="vm-disc"><i class="vm-lit"></i>${icon(s.id)}</span></button></span>`;
const med = s => `<button type="button" class="vm-med" data-id="${s.id}" style="--d:${(.12 + s.i * .08).toFixed(2)}s" aria-label="${s.zh}" aria-pressed="false"><span class="vm-coin"><i class="vm-lit"></i>${icon(s.id)}</span><svg class="vm-arc" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="49" pathLength="100"/></svg><span class="vm-cap" aria-hidden="true"><small lang="en">${s.enLine}</small><b>${s.zh}</b></span></button>`;
const card = s => `<article class="vm-card" data-id="${s.id}" data-page="0" aria-label="${s.zh}" tabindex="-1" inert><div class="vm-body"><div class="vm-in">
  <div class="vm-pic"><i><img src="${s.picture}" alt="" decoding="async" draggable="false"></i></div>
  <div class="vm-win"><div class="vm-pages">
    <section class="vm-p1"><span class="vm-badge">${icon(s.id)}</span><h2 lang="en">${two(s.en)}</h2><h3>${s.zh}</h3><p>${lines(s.line)}</p><dl>${s.rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></section>
    <section class="vm-p2" inert><h3>${lines(s.more.zh)}</h3><p>${lines(s.more.text)}</p></section>
    <section class="vm-p3" inert><h3>繼續探索</h3><ul>${SITES.filter(o => o !== s).map(o => `<li><button type="button" data-go="${o.id}"><i>${icon(o.id)}</i><span><b>${o.zh}</b><small lang="en">${o.enLine}</small></span>${icon('right', 'vm-to')}</button></li>`).join('')}</ul></section>
  </div></div></div>
  <button type="button" class="vm-ib vm-aim" data-do="centre" aria-label="把這裡移回畫面中央">${icon('centre')}</button><button type="button" class="vm-ib vm-x" data-do="close" aria-label="關閉，回到全景">${icon('close')}</button>
  <div class="vm-turn"><button type="button" class="vm-ib" data-page="-1" aria-label="上一頁">${icon('left')}</button><span class="vm-dots" aria-hidden="true"><i></i><i></i><i></i><b></b></span><button type="button" class="vm-ib" data-page="1" aria-label="下一頁">${icon('right')}</button></div>
  <i class="vm-rim"></i><i class="vm-grip"></i></div></article>`;
const item = (at, zh, en, link) => `<${link ? `a href="${at}"` : `button type="button" data-menu="${at}"`} class="cm-item"><span>${zh}</span><small lang="en">${en}</small></${link ? 'a' : 'button'}>`;

const HTML = `
<div class="vm-veil" aria-hidden="true"></div><div class="vm-shade" aria-hidden="true"></div>
<div class="vm-marks" role="group" aria-label="四個領域在地圖上的位置">${SITES.map(mark).join('')}</div>
<div class="vm-title"><h1 lang="en">${two(TITLES.home.en)}</h1><p>${lines(TITLES.home.zh)}</p></div>
<nav class="vm-row" aria-label="四大投資領域">${SITES.map(med).join('')}<button type="button" class="vm-med vm-play" data-id="play" style="--d:.5s" aria-label="自動巡覽"><span class="vm-coin"><i class="vm-lit"></i>${icon('play', 'is-play')}${icon('pause', 'is-pause')}</span><span class="vm-cap" aria-hidden="true"><small lang="en">AUTO TOUR</small><b>自動巡覽</b></span></button></nav>
${SITES.map(card).join('')}
<section class="vm-tour" aria-label="自動巡覽" inert><div class="vm-tour-t"><h2 lang="en">${two(TITLES.tour.en)}</h2><p>${TITLES.tour.zh}</p></div>
  <div class="vm-bar"><i class="vm-k"><i></i></i><button type="button" class="vm-ib" data-tour="prev" aria-label="上一站">${icon('back')}</button><button type="button" class="vm-ib" data-tour="hold" aria-label="暫停">${icon('pause', 'is-pause')}${icon('play', 'is-play')}</button><button type="button" class="vm-ib" data-tour="next" aria-label="下一站">${icon('skip')}</button><span class="vm-n"><b>1</b> / ${SITES.length}</span><span class="vm-who">${SITES.map(s => `<span data-id="${s.id}">${s.zh}</span>`).join('')}</span><button type="button" class="vm-ib" data-tour="close" aria-label="結束巡覽">${icon('close')}</button></div></section>
<nav class="cm-menu cm-pop" id="cm-menu" aria-label="選單">${item('index.html', '首頁', 'HOME', 1)}${item('news.html', '最新消息', 'LATEST NEWS', 1)}${item('index.html', '聯絡我們', 'CONTACT US', 1).replace('cm-item', 'cm-item is-phone')}<div class="gap"></div>${SITES.map(s => item(s.id, s.zh, s.enLine)).join('')}<div class="gap"></div>${item('home', '山谷全景', 'THE VALLEY')}${item('tour', '自動巡覽', 'AUTO TOUR')}</nav>
<p class="vm-live" aria-live="polite"></p>`;

export function createUI(on = {}) {
  const tell = (k, ...a) => { try { return on[k]?.(...a); } catch (e) { console.error(e); } };
  const ui = doc.getElementById('ui') || doc.body.appendChild(Object.assign(doc.createElement('div'), { id: 'ui' }));
  ui.insertAdjacentHTML('beforeend', HTML); if (root.dataset.cm === 'none') delete root.dataset.cm; root.dataset.ui = 'load';
  window.mapMiss ||= window.cmMiss;                                      /* 3D 沒有載到時，外殼那一句話 */
  const $ = s => ui.querySelector(s), $$ = s => [...ui.querySelectorAll(s)];
  const S = { ready: false, open: false, shown: false, at: null, hot: null, cap: null, tour: false, hold: false, mine: false, key: false, fly: false, k: -1 }, V = { w: innerWidth, h: innerHeight, small: false, r: 23, card: [0, 0, 0, 0], row: [0, 0, 0, 0], keep: [] };

  /* 自己會停的小馬達：載入的數字、滑鼠圓圈、卡片跟著滑鼠轉，全部到位就不再要下一格 */
  const jobs = new Set; let raf = 0, was = 0;
  const spin = t => { const dt = Math.min(50, t - was || 16); was = t; raf = 0; for (const f of jobs) if (!f(dt)) jobs.delete(f); if (jobs.size) raf = requestAnimationFrame(spin); };
  const run = f => { jobs.add(f); if (!raf) { was = performance.now(); raf = requestAnimationFrame(spin); } }, near = (dt, rate) => 1 - Math.exp(-dt * rate / 1000);

  /* ---------- 載入：細圓環和百分比 ---------- */
  const loader = doc.getElementById('loader'), pct = loader?.querySelector('b'), arc = loader?.querySelector('.fg'), wait = loader?.querySelector('.cm-wait'), L = { v: 0, to: 0, n: -1, wait: 0 };
  /* 等 3D 準備的那幾秒，數字也慢慢往上走，不會停住不動 */
  const loading = dt => { L.wait += dt; const to = S.ready ? 1 : Math.min(.97, L.to + .19 * (1 - Math.exp(-L.wait / 4200))); L.v += Math.max(0, to - L.v) * near(dt, S.ready ? 15 : 5); if (S.ready && 1 - L.v < .004) L.v = 1; const n = Math.round(L.v * 100); if (n !== L.n && pct) { L.n = n; pct.textContent = n; arc.style.strokeDashoffset = 100 - n; } if (S.ready && L.v >= 1) open(); return !S.open; };
  function setLoad(k, text) { k = clamp(+k || 0); if (k > L.to) { L.to = k; L.wait = 0; } if (text && wait && wait.textContent !== text) wait.textContent = text; run(loading); }
  function setReady() { if (S.ready) return; S.ready = true; L.to = 1; run(loading); setTimeout(open, 520); }
  function open() { if (S.open) return; S.open = true; measure(); root.dataset.ui = 'on'; if (loader) { loader.classList.add('is-done'); setTimeout(() => loader.remove(), 1600); } }

  /* ---------- 量一次（不在每一格裡）---------- */
  const M = {}, B = {}, K = {}; let sizeT = 0;
  for (const s of SITES) M[s.id] = { id: s.id, el: $(`.vm-mark[data-id="${s.id}"]`), stem: $(`.vm-stem[data-id="${s.id}"]`), foot: $(`.vm-foot[data-id="${s.id}"]`), name: $(`.vm-mark[data-id="${s.id}"] .vm-name`), w: 170, h: 46, zh: 80, en: 140, x: 0, y: 0, fx: 0, fy: 0, r: 23, way: 0, s: 0, ox: 0, oy: 0, vis: false, on: false, bare: false, a: '', b: '', c: '', n: '' };
  const all = Object.values(M);
  for (const el of $$('.vm-med')) B[el.dataset.id] = el;
  for (const el of $$('.vm-card')) K[el.dataset.id] = { id: el.dataset.id, el, img: el.querySelector('.vm-pic i'), badge: el.querySelector('.vm-badge'), secs: [...el.querySelectorAll('section')], page: 0 };
  const rect = el => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; };
  function measure() {
    V.w = innerWidth; V.h = innerHeight; V.small = mq('(max-width: 760px), (max-aspect-ratio: 17/20)'); V.r = (M[ids[0]].el.offsetWidth || 46) / 2;
    for (const m of all) { const [zh, en] = m.name.children; m.w = m.name.offsetWidth; m.h = m.name.offsetHeight; m.zh = zh.offsetWidth; m.en = en.offsetWidth; m.r = S.at && m.id !== S.at ? 5 : V.r; m.n = ''; }
    const c = K[ids[0]].el, r = $('.vm-row'), h = $('.vm-title'); V.card = [c.offsetLeft, c.offsetTop, c.offsetWidth, c.offsetHeight]; V.row = [r.offsetLeft, r.offsetTop, r.offsetLeft + r.offsetWidth + (V.small ? 0 : V.r * 3.4), r.offsetTop + r.offsetHeight];
    V.keep = [V.row, [h.offsetLeft, h.offsetTop, h.offsetLeft + h.offsetWidth, h.offsetTop + h.offsetHeight], ...['.cm-brand', '.cm-top'].map(q => $(q)).filter(Boolean).map(rect)];      /* 名字也不要壓到標題、圓鈕、上面的按鈕 */
    names(true);
  }
  addEventListener('resize', () => { clearTimeout(sizeT); sizeT = setTimeout(measure, 120); }); doc.fonts?.ready.then(() => measure());

  /* ---------- 圓點：每一格只搬動 ---------- */
  const marks = $('.vm-marks');
  function place(id, x, y, footX, footY, visible) {
    const m = M[id]; if (!m) return; m.vis = !!visible;
    if (visible) {
      /* 停下來以後對齊到整數像素，字才清楚。差的那半個像素分五格慢慢補上、要動了再慢慢退掉：每一格各自取整會來回跳 */
      const calm = Math.abs(x - m.x) + Math.abs(y - m.y) < .003; m.x = x; m.y = y; m.fx = footX; m.fy = footY;
      if (calm) { const ox = snap(x) - x, oy = snap(y) - y; if (!m.s || Math.abs(ox - m.ox) < .5) m.ox = ox; if (!m.s || Math.abs(oy - m.oy) < .5) m.oy = oy; }
      m.s = clamp(m.s + (calm ? .2 : -.2)); x += m.ox * m.s; y += m.oy * m.s;
      const a = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`; if (a !== m.a) m.el.parentNode.style.transform = m.a = a;
      if (!m.bare) {                                                       /* 縮成小點的沒有細線和亮點，不用寫 */
        const dx = footX - x, dy = footY - y, far = Math.hypot(dx, dy) || 1, ux = dx / far, uy = dy / far, r = V.r - 1, len = Math.max(0, far - r);
        const b = `translate3d(${(x + ux * r).toFixed(1)}px,${(y + uy * r).toFixed(1)}px,0) rotate(${(-Math.atan2(ux, uy)).toFixed(4)}rad) scaleY(${(len / 100).toFixed(3)})`; if (b !== m.b) m.stem.parentNode.style.transform = m.b = b;
        const c = `translate3d(${footX.toFixed(1)}px,${footY.toFixed(1)}px,0)`; if (c !== m.c) m.foot.parentNode.style.transform = m.c = c;
      }
    }
    m.under = !!S.at && m.id !== S.at && (inside(x, y, V.card[0], V.card[1], V.card[0] + V.card[2], V.card[1] + V.card[3], 22) || inside(x, y, V.row[0], V.row[1], V.row[2], V.row[3], 16) || y < (V.small ? 70 : 104));      /* 小點跑到卡片、圓鈕後面：收起來，不要從邊緣露出半個 */
    seen(m); if (id === ids[ids.length - 1] && !S.fly) names();
  }
  const snap = v => Math.round(v * (devicePixelRatio || 1)) / (devicePixelRatio || 1);
  const inside = (x, y, x0, y0, x1, y1, more) => x > x0 - more && x < x1 + more && y > y0 - more && y < y1 + more;
  function seen(m) { const v = S.shown && m.vis && !m.under; if (v === m.on) return; m.on = v; for (const el of [m.el, m.stem, m.foot]) el.classList.toggle('is-on', v); m.el.inert = !v; }

  /* 名字放在圓點的右邊、左邊或上面：不出畫面、不壓到別的圓點、細線和字；差得夠多才換，換的時候先淡掉，不會跳 */
  const over = (ax, ay, aX, aY, bx, by, bX, bY) => Math.max(0, Math.min(aX, bX) - Math.max(ax, bx)) * clamp((Math.min(aY, bY) - Math.max(ay, by)) / 6);
  const left = (m, way) => way === 0 ? m.x + m.r + T.gap : way === 1 ? m.x - m.r - T.gap - m.zh : clamp(m.x - m.zh / 2, T.edge, V.w - T.edge - m.zh), mid = (m, way) => way === 2 ? m.y - m.r - 17 : m.y;
  function cost(m, way) {
    const x = left(m, way), y = mid(m, way), X = x + m.zh, wide = Math.max(m.zh, m.en); let c = way === 0 ? 0 : way === 1 ? 4 : 14;
    c += (Math.max(0, T.edge - (way === 1 ? X - wide : x)) + Math.max(0, (way === 0 ? x + wide : X) - V.w + T.edge)) * 4;
    for (const o of all) if (o !== m && o.vis) { const r = o.r + 9, ox = left(o, o.way), oy = mid(o, o.way);
      c += 3 * over(x, y - 12, X, y + 12, o.x - r, o.y - r, o.x + r, o.y + r) + 3 * over(x, y - 12, X, y + 12, Math.min(o.x, o.fx) - 9, o.y, Math.max(o.x, o.fx) + 9, o.fy + 9); if (!S.at) c += over(x, y - 12, X, y + 12, ox - 14, oy - 16, ox + o.zh + 14, oy + 16); }
    if (!S.at) for (const z of V.keep) c += 2 * over(x, y - 12, X, y + 12, z[0], z[1], z[2], z[3]);
    return c;
  }
  let sideT = 0;
  function names(now) { const t = performance.now(); if (!now && t - sideT < 100) return; sideT = t; for (const m of all) if (m.vis) { let way = m.way, best = cost(m, way) - (now ? 0 : 18); for (let i = 0; i < 3; i++) if (i !== m.way) { const c = cost(m, i); if (c < best) { best = c; way = i; } } if (now || way === m.way) { if (!m.swap) { m.way = way; hang(m); } } else if (!m.swap) { m.swap = setTimeout(() => { m.swap = 0; m.way = way; hang(m); m.el.classList.remove('is-swap'); }, 170); m.el.classList.add('is-swap'); } } }
  function hang(m) {                                                       /* 三個位置都只用 transform：整塊搬過去，兩行字各自靠邊 */
    const pad = (m.w - Math.max(m.zh, m.en)) / 2, wide = Math.max(m.zh, m.en), k = m.way === 0 ? 0 : m.way === 1 ? 1 : .5, x = left(m, m.way) - m.x - pad - (wide - m.zh) * k, y = m.way === 2 ? -m.r - m.h + 3 : -m.h / 2;
    const n = `translate3d(${Math.round(x)}px,${Math.round(y)}px,0)`; if (n === m.n) return; m.n = n; m.name.style.transform = n; const [zh, en] = m.name.children; zh.style.translate = `${Math.round((wide - m.zh) * k)}px`; en.style.translate = `${Math.round((wide - m.en) * k)}px`;
  }

  /* ---------- 滑鼠移上去：地圖上的圓點和下面的圓鈕互相亮 ---------- */
  const row = $('.vm-row');
  function hover(id, say = true) { if (id === S.hot) return; S.hot = id; for (const i of ids) { M[i].el.classList.toggle('is-hot', i === id); B[i].classList.toggle('is-hot', i === id); M[i].el.parentNode.style.zIndex = i === id ? 3 : ''; } if (say) tell('hover', id); }
  function cap(id) { const v = id || S.at; if (v === S.cap) return; S.cap = v; for (const k in B) B[k].classList.toggle('is-cap', k === v); }
  const setHover = id => hover(ids.includes(id) ? id : null, false);
  for (const el of [...$$('.vm-mark'), ...$$('.vm-med'), ...$$('.vm-p3 button')]) {
    const id = el.dataset.id || el.dataset.go, below = el.classList.contains('vm-med'), into = () => { if (ids.includes(id)) hover(id); if (below) cap(id); }, away = () => { hover(null); if (below) cap(null); };
    el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') into(); }); el.addEventListener('pointerleave', away);
    el.addEventListener('focus', () => { if (el.matches(':focus-visible')) into(); }); el.addEventListener('blur', away);
  }

  /* ---------- 換地方：標題先走、舊卡片滑出去、飛到一半多新卡片滑進來 ---------- */
  const title = $('.vm-title'), shade = $('.vm-shade'), live = $('.vm-live'); let inT = 0, restT = 0, backT = 0, nameT = 0, bareT = 0, sayT = 0;
  const head = v => { title.classList.toggle('is-on', v); shade.classList.toggle('is-on', v); };
  function setStop(id, { seconds = 0, cut = false } = {}) {
    id = K[id] ? id : null; const last = S.at; S.at = id; if (!id) S.key = false; clearTimeout(inT); clearTimeout(restT); clearTimeout(backT); clearTimeout(nameT); if (S.hold && !S.mine) release();
    for (const m of all) { m.el.classList.toggle('is-open', m.id === id); for (const el of [m.el, m.stem, m.foot]) el.classList.toggle('is-dot', !!id && m.id !== id); m.el.setAttribute('aria-label', siteOf(m.id).zh + (m.id === id ? '，移回畫面中央' : '')); }
    /* 飛行中名字先收起來，快停了才放到新的位置、淡進來 */
    S.fly = true; marks.classList.add('is-fly'); clearTimeout(bareT); for (const m of all) if (!id || m.id === id) m.bare = false; if (id) bareT = setTimeout(() => { for (const m of all) m.bare = m.id !== id; }, 320);
    nameT = setTimeout(() => { S.fly = false; for (const m of all) m.r = id && m.id !== id ? 5 : V.r; names(true); marks.classList.remove('is-fly'); }, cut || less ? 60 : Math.max(280, seconds * 1000 * (id ? 1 : T.names)));
    for (const i of ids) { B[i].classList.toggle('is-at', i === id); B[i].setAttribute('aria-pressed', i === id); } row.classList.toggle('has-at', !!id); root.toggleAttribute('data-open', !!id); cap(null); stops(id);
    for (const k of Object.values(K)) if (k.id !== id) leave(k);
    /* 起飛那一格只換圓點和圓鈕；卡片下一格才準備，念出來的字等停好才換，第一格就不會頓 */
    clearTimeout(sayT); sayT = setTimeout(() => { live.textContent = id ? `${siteOf(id).zh}：${siteOf(id).line}` : last ? '山谷全景' : ''; }, seconds * 1000 + 350);
    if (id) { head(false); if (cut || less) { ready(K[id]); enter(K[id], cut); } else { requestAnimationFrame(() => { if (S.at === id) ready(K[id]); }); inT = setTimeout(enter, seconds * T.card * 1000, K[id]); } }
    else backT = setTimeout(head, cut || less ? 0 : seconds * T.back * 1000, S.shown);
  }

  /* ---------- 卡片：每個地方一張，舊的滑走、新的滑進來 ---------- */
  function ready(k) { clearTimeout(k.out); page(k, 0, true); k.el.style.removeProperty('--y'); k.el.classList.add('is-live'); }                       /* 飛行一開始就先在畫面外畫好，滑進來時不用再畫 */
  function enter(k, cut) { const el = k.el; el.inert = false; if (S.key) { S.key = false; el.focus({ preventScroll: true }); } el.classList.toggle('is-cut', !!cut); el.classList.add('is-in'); restT = setTimeout(() => { el.classList.add('is-rest'); requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('is-cut'))); }, cut || less ? 0 : T.slide); }
  /* 排演：瀏覽器第一次畫「圖、漸淡、毛玻璃、移動中的圖」要準備 0.05–0.1 秒，會頓一下。載入畫面還在的時候先在角落走一遍（樣式在 ui.css 的 data-warm），
     等圖都解好、畫面連續順了才收。main.js 在 3D 準備好以後 await 它；以後再來就幾乎不用等 */
  async function warm(most = 1400) {
    const beat = () => new Promise(r => { const t = setTimeout(r, 400); requestAnimationFrame(() => { clearTimeout(t); r(); }); }), t0 = performance.now();
    await Promise.race([Promise.all($$('.vm-pic img').map(i => i.decode().catch(() => { }))), new Promise(r => setTimeout(r, most))]);
    root.toggleAttribute('data-warm', true); let n = 0, calm = 0, was = performance.now();
    while (n < 14 || calm < 8) { await beat(); const now = performance.now(); calm = now - was < 26 ? calm + 1 : 0; was = now; n++; if (now - t0 > most) break; }
    root.toggleAttribute('data-warm', false); await beat(); await beat(); return performance.now() - t0;
  }
  function leave(k) {
    const el = k.el; if (!el.classList.contains('is-live')) return; const had = el.contains(doc.activeElement) && doc.activeElement.matches(':focus-visible'); el.classList.remove('is-in', 'is-rest', 'is-cut'); still(k); if (had) (B[S.at || k.id]).focus({ preventScroll: true }); requestAnimationFrame(() => { if (!el.classList.contains('is-in')) el.inert = true; });
    clearTimeout(k.out); k.out = setTimeout(() => { if (!el.classList.contains('is-in')) { el.classList.remove('is-live'); el.style.removeProperty('--y'); } }, 520);
  }
  function page(k, n, quiet) { const c = k.secs.length; n = (n + c) % c; k.page = n; k.el.classList.toggle('is-quiet', !!quiet); k.el.dataset.page = n; k.secs.forEach((s, i) => { s.inert = i !== n; }); if (!quiet) live.textContent = `第 ${n + 1} 頁，共 ${c} 頁`; }

  /* 滑鼠在卡片上：圖和徽章差一點點地移動，看起來有前後。離開就回正 */
  const G = { k: null, x: 0, y: 0, tx: 0, ty: 0 };
  const lean = dt => { const e = near(dt, 7); G.x += (G.tx - G.x) * e; G.y += (G.ty - G.y) * e; const end = Math.abs(G.tx - G.x) + Math.abs(G.ty - G.y) < .002; if (end) { G.x = G.tx; G.y = G.ty; }
    if (G.k) { const flat = !G.x && !G.y, at = n => flat ? '' : `${(G.x * n).toFixed(2)}px ${(G.y * n).toFixed(2)}px`; G.k.img.style.translate = at(-T.drift); G.k.badge.style.translate = at(T.rise); } return !end; };
  const still = k => { if (G.k === k) { G.tx = G.ty = 0; run(lean); } };
  if (mouse && !less) for (const k of Object.values(K)) {
    k.el.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || V.small || !k.el.classList.contains('is-rest')) return; if (G.k !== k) { if (G.k) G.k.img.style.translate = G.k.badge.style.translate = ''; G.k = k; G.x = G.y = 0; } const [x, y, w, h] = V.card; G.tx = clamp((e.clientX - x) / w * 2 - 1, -1, 1); G.ty = clamp((e.clientY - y) / h * 2 - 1, -1, 1); run(lean); }, { passive: true });
    k.el.addEventListener('pointerleave', () => still(k));
  }

  /* 手機：往下滑關掉、左右滑換頁 */
  for (const k of Object.values(K)) {
    const D = { on: false }, el = k.el;
    el.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') Object.assign(D, { on: true, id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), way: '' }); });
    el.addEventListener('pointermove', e => { if (!D.on || e.pointerId !== D.id) return; const dx = e.clientX - D.x, dy = e.clientY - D.y; if (!D.way && Math.hypot(dx, dy) > 9) { D.way = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'; try { el.setPointerCapture(D.id); } catch { } } if (D.way === 'y' && V.small) { el.classList.add('is-drag'); el.style.setProperty('--y', Math.max(0, dy).toFixed(1) + 'px'); } });
    const end = e => { if (!D.on || e.pointerId !== D.id) return; D.on = false; const dx = e.clientX - D.x, dy = e.clientY - D.y, quick = performance.now() - D.t < 260; el.classList.remove('is-drag');
      if (e.type === 'pointerup' && D.way === 'x' && Math.abs(dx) > (quick ? 28 : T.swipe)) page(k, clamp(k.page + (dx < 0 ? 1 : -1), 0, k.secs.length - 1)); if (e.type === 'pointerup' && D.way === 'y' && V.small && dy > (quick ? 34 : 110)) tell('go', null); else el.style.setProperty('--y', '0px'); };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  }
  /* 圖沒有到：把 img 拿掉，留下底下的漸層；到了就先解好，滑進來不會頓 */
  for (const img of $$('.vm-pic img')) { img.addEventListener('error', () => img.remove(), { once: true }); img.decode?.().catch(() => { }); }

  /* ---------- 自動巡覽 ---------- */
  const tourBox = $('.vm-tour'), bar = $('.vm-k').firstElementChild, count = $('.vm-n b'), who = $$('.vm-who span'), hold = $('[data-tour="hold"]'), play = B.play, arcs = Object.fromEntries(ids.map(i => [i, B[i].querySelector('.vm-arc circle')]));
  function stops(id) { if (S.tour || S.hold) { const i = ids.indexOf(id); if (i >= 0 && count.textContent !== String(i + 1)) count.textContent = i + 1; for (const n of who) n.classList.toggle('is-on', n.dataset.id === id); } fill(0); }
  function fill(k) { k = Math.round(clamp(k) * 250) / 250; if (k === S.k && S.kAt === S.at) return; if (S.kAt && S.kAt !== S.at) arcs[S.kAt].style.strokeDashoffset = 100; S.k = k; S.kAt = S.at; bar.style.transform = `scaleX(${k})`; if (S.at) arcs[S.at].style.strokeDashoffset = (100 - k * 100).toFixed(1); }
  function setTour(v, k = 0) {
    v = !!v; if (v) { fill(k); if (S.hold) { S.hold = false; paint(); } } if (v === S.tour) return; S.tour = v; if (!v && S.hold) { paint(); return; } paint(); if (v) stops(S.at); if (!v) fill(0);
  }
  function paint() { const v = S.tour || S.hold; root.toggleAttribute('data-tour', v); tourBox.classList.toggle('is-on', v); tourBox.classList.toggle('is-hold', S.hold); tourBox.inert = !v; play.classList.toggle('is-at', S.tour); play.classList.toggle('is-run', S.tour); play.setAttribute('aria-label', S.tour ? '停止巡覽' : '自動巡覽'); hold.setAttribute('aria-label', S.hold ? '繼續' : '暫停'); }
  function release() { S.hold = false; paint(); fill(0); }
  const own = f => { S.mine = true; try { f(); } finally { S.mine = false; } };                                    /* 播放列自己按的：不要把播放列收掉 */
  const TOUR = {
    hold() { if (S.hold) { const k = S.k; S.hold = false; own(() => tell('tour', true, k)); } else { const k = S.k; S.hold = true; own(() => tell('tour', false)); fill(k); } paint(); },
    prev() { const run = S.tour; own(() => { tell('prev'); if (run && S.at) tell('tour', true); }); if (!S.at) release(); },
    next() { const run = S.tour; own(() => { tell('next'); if (run && S.at) tell('tour', true); }); if (!S.at) release(); },
    close() { if (S.hold) release(); tell('tour', false); }
  };

  /* ---------- 顯示：開場飛到一半多，標題、圓鈕、圓點一個接一個出現 ---------- */
  function show(v) { v = v !== false; if (v === S.shown) return; S.shown = v; root.toggleAttribute('data-shown', v); row.classList.toggle('is-on', v); if (!S.at) head(v); for (const m of all) seen(m); if (v) setTimeout(() => ui.classList.add('is-past'), 1600); }

  /* ---------- 按鈕、選單、鍵盤 ---------- */
  const burger = $('.cm-burger'), nav = $('.cm-menu'), isMenu = () => nav.classList.contains('is-open');
  function menu(v, key) { nav.classList.toggle('is-open', v); nav.inert = !v; burger?.setAttribute('aria-expanded', v); if (v && key) nav.querySelector('.cm-item').focus(); }
  ui.addEventListener('click', e => {
    const b = e.target.closest('button,a'); if (!b) return; const d = b.dataset, key = !e.detail; if (!key) b.blur(); S.key = key && !!(d.go || d.menu || b.matches('.vm-med, .vm-mark'));      /* 用鍵盤打開的：焦點跟著進到卡片 */
    if (d.menu) { menu(false); d.menu === 'tour' ? tell('tour', true) : tell('go', ids.includes(d.menu) ? d.menu : null); }
    else if (d.go) tell('go', d.go); else if (d.tour) TOUR[d.tour](); else if (d.page) { const k = K[b.closest('.vm-card').dataset.id]; page(k, k.page + +d.page); }
    else if (d.do === 'centre') tell('centre'); else if (d.do === 'close') tell('go', null); else if (b === burger) menu(!isMenu(), key);
    else if (b === play) tell('tour', !S.tour); else if (b.classList.contains('vm-med')) tell('go', d.id === S.at ? null : d.id); else if (b.classList.contains('vm-mark')) d.id === S.at ? tell('centre') : tell('go', d.id);
  });
  addEventListener('pointerdown', e => { if (isMenu() && !nav.contains(e.target) && !burger?.contains(e.target)) menu(false); }, true);
  addEventListener('keydown', e => {
    if (!isMenu()) return; const list = [...nav.querySelectorAll('.cm-item')].filter(n => n.offsetHeight), i = list.indexOf(doc.activeElement), to = { ArrowDown: i + 1, ArrowUp: i < 0 ? -1 : i - 1, Home: 0, End: -1 }[e.key];
    if (e.key === 'Escape') { menu(false); burger?.focus(); } else if (to !== undefined) list.at(to % list.length).focus(); else return; e.preventDefault(); e.stopImmediatePropagation();
  }, true);
  nav.addEventListener('focusout', e => { if (e.relatedTarget !== burger && !nav.contains(e.relatedTarget)) setTimeout(() => { if (isMenu() && !nav.contains(doc.activeElement) && doc.activeElement !== burger) menu(false); }, 0); });
  ui.addEventListener('dragstart', e => e.preventDefault());

  /* ---------- 滑鼠的小圓圈（首頁那一個）---------- */
  if (mouse && !less) {
    const c = doc.createElement('div'); c.className = 'cm-cursor'; c.setAttribute('aria-hidden', 'true'); c.innerHTML = '<i></i><i></i>'; doc.body.append(c); const [o, dot] = c.children, P = { x: 0, y: 0, rx: 0, ry: 0, s: 1, hot: false, on: false };
    const trail = dt => { const k = near(dt, 13.4); P.rx += (P.x - P.rx) * k; P.ry += (P.y - P.ry) * k; P.s += ((P.hot ? 1.6 : 1) - P.s) * k; o.style.transform = `translate3d(${P.rx.toFixed(1)}px,${P.ry.toFixed(1)}px,0) scale(${P.s.toFixed(3)})`; return Math.abs(P.x - P.rx) + Math.abs(P.y - P.ry) > .3 || Math.abs((P.hot ? 1.6 : 1) - P.s) > .004; };
    addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; P.x = e.clientX; P.y = e.clientY; if (!P.on) { P.on = true; P.rx = P.x; P.ry = P.y; c.classList.add('is-on'); } dot.style.transform = `translate3d(${P.x}px,${P.y}px,0)`; const hot = !!e.target.closest?.('a,button'); if (hot !== P.hot) c.classList.toggle('is-hot', P.hot = hot); run(trail); }, { passive: true });
    doc.addEventListener('mouseleave', () => { P.on = false; c.classList.remove('is-on'); });
  }

  for (const m of all) m.el.inert = true; nav.inert = true; for (const id of ids) arcs[id].style.strokeDashoffset = 100; stops(null); measure();
  window.__TURN__?.ready?.();                                            /* 從別頁用水面轉場過來：載入畫面已經在底下，水面可以退了 */
  return { setLoad, setReady, warm, show, setStop, place, setHover, setTour, page: n => { if (S.at) page(K[S.at], n); }, T };
}
