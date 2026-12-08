/* RISE END · team U (2026-12-03). The -ui chrome for the new end (chapter pill / icon row / CONTACT / BACK TO TOP), via window.__RISE_END__ (team F). Stub by the lead.
   The chapter state itself is F's (why-sea.js endSection: .finnovation-ui[data-site-section] = '4' on the world's sky leg, '2' on the sea), and
   rise-ui.js follows it: the pill reads 05 全球布局 GLOBAL PRESENCE, the counter 05 / 05, icon 05 is lit. What this file adds:
   · CLICKS (window, capture phase: before rise-ui.js's own handler on #ru-chrome and the page's [data-section] handler, site-sections.js,
     which would otherwise send 05 to the engine's inert world):
       CONTACT · 聯絡我們 (top bar)                          → __RISE_END__.go('contact')   (the footer)
       anything for chapter 05: icon 05, INDEX 05, the rail's 05, the menu's 05, the footer menu's 全球布局, the pill's › from 04
                                                          → __RISE_END__.go('global')    (the Earth)
       the footer's 我們的理念                                → __RISE_END__.go('principles')
       anything for chapter 03 while the sky leg is up (footer menu 為何選擇我們, icon 03, INDEX 03)
                                                          → __RISE_END__.go('sea')       (the page's own way does nothing there)
       the pill's ‹ on 05                                  → __RISE_END__.go('sea-last')  (the chapter before 05 that exists here)
       anything for chapter 04 最新消息                      → nothing (no news on this page; the page's own way hangs, see NEWS below)
     The footer menu's 01, 02, 04, 四大投資策略 (data-section 1, as on index1-5-flow) and BACK TO TOP (data-section 0) keep the page's own way
     (site-sections.js goSection: the journey jumps, the dive closes, why-sea.js closes the world).
     Without __RISE_END__ (not built yet, failed) every click keeps the page's own way.
   · CREDIT: once the planet is team G's model (__RISE_END__.state.earth === 'model') the old earth map is no longer drawn, so the footer's
     legal line credits the model (savounited, CC BY 4.0; G's EARTH_CREDIT) in place of the old map's line; with the old globe it stays as it was; with ?earthRoi=1 (the old map drawn over the model again) both stand.
   Without html[data-rise-end] this file returns at once. Live: window.__RISE_END_UI__.state. */
(() => {
  'use strict';
  const html = document.documentElement;
  if (!html.hasAttribute('data-rise-end')) return;
  const S = { clicks: 0, last: '', credit: 'old', passed: 0 };
  const E = () => window.__RISE_END__;
  const go = part => { const e = E(); if (!e || typeof e.go !== 'function') return false; try { return e.go(part) !== false; } catch (error) { S.error = String(error?.message || error); return false; } };

  /* ---------------- clicks ---------------- */
  const sky = () => E()?.state?.leg === 'sky';
  function partOf(t) {
    if (t.closest('#ru-chrome .ru-contact')) return 'contact';
    /* the pill's ‹ on 05: the chapter before that exists on this page is the sea (04 has none, below) */
    if (t.closest('#ru-chrome .ru-prev') && document.querySelector('.finnovation-ui')?.dataset.siteSection === '4') return 'sea-last';
    if (t.closest('#fiWorld .fiw-outro-links [data-world-go="principles"]')) return 'principles';
    if (t.closest('[data-section="4"]')) return 'global';   /* rise-ui.js presses the rail's own button for 05 (icon, INDEX, the pill's ›): it passes here too */
    /* 03 為何選擇我們 from the sky leg: the page's own way does nothing there (the dive is already 'in'; F 17:40), so back up to the sea's first card */
    if (t.closest('[data-section="2"]') && sky()) return 'sea';
    return '';
  }
  /* 04 最新消息 has no section on this page: the page's own way (site-sections.js goSection(3) → cardsAt → the engine's inert world, whose
     `ready` never resolves) leaves its chapter veil up for good and every later chapter link queued behind it (measured 2026-12-03 from the
     footer). With html[data-rise-end] the link does nothing instead, and the footer's 最新消息 reads as unavailable, as the rail's own dimmed
     links do (flow2-scope.js). */
  const NEWS = '[data-section="3"]';
  function markNews() {
    for (const b of document.querySelectorAll('#fiWorld .fiw-menu ' + NEWS)) { b.setAttribute('aria-disabled', 'true'); b.classList.add('re-off'); b.title = '本頁未設最新消息'; }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', markNews, { once: true }); else markNews();
  addEventListener('click', ev => {
    const t = ev.target instanceof Element ? ev.target : null; if (!t) return;
    if (t.closest(NEWS) && !t.closest('#flow2-static-news, .flow2-static-news')) { ev.preventDefault(); ev.stopImmediatePropagation(); S.news = (S.news || 0) + 1; return; }
    const part = partOf(t); if (!part) return;
    if (!go(part)) { S.passed++; return; }
    ev.preventDefault(); ev.stopImmediatePropagation();
    S.clicks++; S.last = part;
    document.querySelector('.finnovation-ui .fi-menu[open]')?.close?.();   /* as the page does for its own menu links */
  }, true);

  /* ---------------- BACK TO TOP: the page's start ----------------
     The page's own way (data-section 0 → site-sections.js goSection(0)) closes the world and puts the journey at its first place, which on this
     page is the canyon (flow2-scope.js FROM); the page itself opens before that, under water (rise.js). So once that chapter veil lifts, the
     underwater act is entered at its start with rise.js's own entry (__RISE__.seek(gOpen): begin() + the place the act opens at on load). */
  let topAt = 0;
  function toStart() {
    const R = window.__RISE__, J = window.__MONTIS_STUDY__?.journey, from = window.__FLOW2_SCOPE__?.from ?? 4.87;
    if (!R || typeof R.seek !== 'function' || R.state?.stage !== 'ready' || !J) return false;
    if (R.state?.state === 'gorge') return true;   /* already under water */
    if ((html.dataset.flow2After || 'off') !== 'off' || Math.abs((+J.progress || 0) - from) > .03) return false;
    S.top = R.seek(Number.isFinite(R.state.gOpen) ? R.state.gOpen : Infinity) ? 'under' : 'seek refused'; return true;   /* gOpen: where the act opens on load (rise.js) */
  }
  function watchTop() {
    if (!topAt) return;
    if (toStart()) { topAt = 0; return; }
    if (performance.now() - topAt > 12000) { topAt = 0; S.top = 'gave up'; return; }
    setTimeout(watchTop, 60);
  }
  addEventListener('click', ev => {
    const t = ev.target instanceof Element ? ev.target : null;
    if (!t || !t.closest('#fiWorld .fiw-top')) return;
    topAt = performance.now(); S.top = 'waiting'; setTimeout(watchTop, 300);   /* not stopped: the page's own way runs first (its veil covers ≈ 320 ms) */
  }, true);

  /* ---------------- the legal line: the Earth model's credit once it is the planet ---------------- */
  const CREDIT = { href: 'https://sketchfab.com/3d-models/earth-d92f80d62d0641969d120d6947db5601', text: 'Earth model: “Earth” by savounited (Sketchfab), CC BY 4.0' };   /* G's short form (NOTES 2026-12-03; earth-model.js EARTH_CREDIT) */
  let oldLink = null, oldText = '', oldHref = '';
  /* G 17:12: with ?earthRoi=1 the old globe's Asia picture is drawn over the model again (earth-model.js info.oldMap) → both credits */
  const ROI = new URLSearchParams(location.search).get('earthRoi') === '1';
  let added = null;
  function credit(model) {
    const want = model ? (ROI ? 'both' : 'model') : 'old'; if (want === S.credit) return;
    if (!oldLink) {
      oldLink = [...document.querySelectorAll('#fiWorld .fiw-legalline a')].find(a => /alan zimmerman|earth map/i.test(a.textContent)) || null;
      if (!oldLink) return;
      oldText = oldLink.textContent; oldHref = oldLink.getAttribute('href') || '';
    }
    const only = want === 'model';
    oldLink.textContent = only ? CREDIT.text : oldText;
    oldLink.setAttribute('href', only ? CREDIT.href : oldHref);
    if (want === 'both' && !added) {
      added = oldLink.cloneNode(false); added.textContent = CREDIT.text; added.setAttribute('href', CREDIT.href); oldLink.after(added);
    } else if (want !== 'both' && added) { added.remove(); added = null; }
    S.credit = want;
  }
  const poll = setInterval(() => {
    const st = E()?.state; if (!st) return;
    credit(st.earth === 'model');
  }, 1000);

  window.__RISE_END_UI__ = { get state() { return { ...S }; }, stop() { clearInterval(poll); } };
})();
