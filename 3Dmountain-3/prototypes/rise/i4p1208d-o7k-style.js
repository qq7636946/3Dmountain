/* O7K (opt 12-07 round 3, team K; docs/perf/opt-1207/round3/K.md) — style rules that every element had to try, made bucketable. Same pictures.
   Client: 「那就整理 CSS 解決往回滑的頓」. On: html[data-opt1207] and not ?o7K=0 (?opt1207=0 = all of round 1–3 off). Off = this file returns at once.

   Why: the browser files each style rule under the id / class / tag of the element it styles (its last compound), so an element only tries the rules
   filed under its own names. A last compound made of nothing but a multi-argument :is() / :where() can't be filed, so EVERY element tries it on
   EVERY style recalc. This page has ~255 such rules (shared CSS + the page's own <style> blocks); measured with Chrome's selector stats they were
   ~64% of the matching time, which is why each section swap on the way back restyled 1000–2500 elements at ~40–70 µs each.

   What: a rule  P C:is(A1, …, An)Q::pe { … }  becomes the selector list  P C:is(A1)Q::pe, …, P C:is(An)Q::pe  (single-argument :is() IS filed
   under its argument's own last compound). Same elements match (X:is(A,B) = X:is(A) or X:is(B)); same specificity: an argument whose own
   specificity is lower than the :is() it came from is written :where(Ai) plus never-failing :not(#k7p) / :not(.k7p) / :not(k7p) to make up
   exactly the difference. :where() lists split the same way (no padding needed). The rule keeps its place in its sheet, so the cascade order is
   unchanged; the files on disk are not touched (?o7K=0 serves the original rules). Rules with :has() / & / :-webkit-any are left alone
   (flow2-ui-lockon.js rewrites some :has() itself). A rule whose new selector the browser refuses stays as it was.
   Applied to every same-origin sheet now present and to each one added later (<link> on load, <style> when inserted or rewritten). */
(function () {
  const html = document.documentElement, q = new URLSearchParams(location.search);
  const S = window.__O7K__ = { on: false, sheets: 0, rules: 0, refused: 0, skipped: 0, ms: 0, log: [], pairs: [] };
  if (!html.hasAttribute('data-opt1207') || q.get('o7K') === '0') return;
  S.on = true;
  /* SECOND PASS (12-08, P1/P3/P4 in K.md 第二輪): ?o7K=1 = first pass only */
  const SECOND = q.get('o7K') !== '1';
  S.second = SECOND; S.p1 = 0; S.p3 = 'waiting'; S.p4 = 0; S.ops = [];

  /* ---- tiny selector reader (works on the browser's own serialisation: selectorText) */
  const OPEN = { '(': ')', '[': ']' };
  /* indexes of top-level commas */
  function splitList(s) {
    const out = []; let d = 0, quote = '', from = 0;
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (c === '\\') { i++; continue; }
      if (quote) { if (c === quote) quote = ''; continue; }
      if (c === '"' || c === "'") { quote = c; continue; }
      if (c === '(' || c === '[') d++; else if (c === ')' || c === ']') d--;
      else if (c === ',' && d === 0) { out.push(s.slice(from, i).trim()); from = i + 1; }
    }
    out.push(s.slice(from).trim());
    return out;
  }
  /* end of a balanced group starting at s[i] (an opening bracket); returns index of the closing one */
  function close(s, i) {
    let d = 0, quote = '';
    for (let j = i; j < s.length; j++) {
      const c = s[j];
      if (c === '\\') { j++; continue; }
      if (quote) { if (c === quote) quote = ''; continue; }
      if (c === '"' || c === "'") { quote = c; continue; }
      if (c === '(' || c === '[') d++; else if (c === ')' || c === ']') { d--; if (d === 0) return j; }
    }
    return -1;
  }
  const isIdent = c => /[-\w -￿]/.test(c);
  /* read an identifier (with escapes) from i; returns end index */
  function ident(s, i) {
    while (i < s.length) {
      const c = s[i];
      if (c === '\\') { i++; if (/[0-9a-fA-F]/.test(s[i])) { let k = 0; while (k < 6 && /[0-9a-fA-F]/.test(s[i])) { i++; k++; } if (/\s/.test(s[i])) i++; } else i++; continue; }
      if (isIdent(c)) { i++; continue; }
      break;
    }
    return i;
  }
  /* complex selector -> [{comb, text}] compounds (comb = combinator before it: '', ' ', '>', '+', '~') */
  function compounds(s) {
    const out = []; let i = 0, comb = '', cur = '';
    s = s.trim();
    /* a relative selector (inside :has) may start with a combinator */
    if (/^[>+~]/.test(s)) { comb = s[0]; i = 1; }
    while (i < s.length) {
      const c = s[i];
      if (/\s/.test(c) || c === '>' || c === '+' || c === '~') {
        let j = i, k = '';
        while (j < s.length && (/\s/.test(s[j]) || s[j] === '>' || s[j] === '+' || s[j] === '~')) { if (!/\s/.test(s[j])) k = s[j]; j++; }
        if (cur) { out.push({ comb, text: cur }); cur = ''; comb = k || ' '; } else if (k) comb = k;
        i = j; continue;
      }
      if (c === '(' || c === '[') { const j = close(s, i); if (j < 0) return null; cur += s.slice(i, j + 1); i = j + 1; continue; }
      if (c === '"' || c === "'") return null;
      if (c === '\\') { const j = ident(s, i); cur += s.slice(i, j); i = j; continue; }
      cur += c; i++;
    }
    if (cur) out.push({ comb, text: cur });
    return out;
  }
  /* compound -> simple selector tokens {k: 'type'|'*'|'id'|'class'|'attr'|'pc'|'pe', name, args, text} */
  function tokens(c) {
    const out = []; let i = 0;
    while (i < c.length) {
      const ch = c[i];
      if (ch === '*') { out.push({ k: '*', text: '*' }); i++; continue; }
      if (ch === '#' || ch === '.') { const j = ident(c, i + 1); if (j === i + 1) return null; out.push({ k: ch === '#' ? 'id' : 'class', text: c.slice(i, j) }); i = j; continue; }
      if (ch === '[') { const j = close(c, i); if (j < 0) return null; out.push({ k: 'attr', text: c.slice(i, j + 1) }); i = j + 1; continue; }
      if (ch === ':') {
        const pe = c[i + 1] === ':'; const a = i + (pe ? 2 : 1), j = ident(c, a); if (j === a) return null;
        const name = c.slice(a, j).toLowerCase(); let args = null, end = j;
        if (c[j] === '(') { const k = close(c, j); if (k < 0) return null; args = c.slice(j + 1, k); end = k + 1; }
        const legacy = !pe && /^(before|after|first-line|first-letter)$/.test(name);
        out.push({ k: pe || legacy ? 'pe' : 'pc', name, args, text: c.slice(i, end) }); i = end; continue;
      }
      if (isIdent(ch) || ch === '\\' || ch === '|') { const j = ident(c, i); if (c[j] === '|') { const k = ident(c, j + 1); out.push({ k: 'type', text: c.slice(i, k) }); i = k; continue; } out.push({ k: 'type', text: c.slice(i, j) }); i = j; continue; }
      return null;
    }
    return out;
  }
  /* specificity (Selectors 4) */
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const gt = (a, b) => a[0] !== b[0] ? a[0] > b[0] : a[1] !== b[1] ? a[1] > b[1] : a[2] > b[2];
  const maxOf = list => { let m = [0, 0, 0]; for (const x of list) { const v = spec(x); if (v === null) return null; if (gt(v, m)) m = v; } return m; };
  function specTok(t) {
    if (t.k === 'id') return [1, 0, 0];
    if (t.k === 'class' || t.k === 'attr') return [0, 1, 0];
    if (t.k === 'type' || t.k === 'pe') return t.k === 'pe' && t.name === 'slotted' ? null : [0, 0, 1];
    if (t.k === '*') return [0, 0, 0];
    /* pseudo-classes */
    if (t.name === 'where') return [0, 0, 0];
    if (t.name === 'is' || t.name === 'not' || t.name === 'has' || t.name === 'matches') return maxOf(splitList(t.args || ''));
    if (/^nth-(last-)?child$/.test(t.name) && t.args && / of /i.test(t.args)) { const m = maxOf(splitList(t.args.slice(t.args.search(/ of /i) + 4))); return m && add([0, 1, 0], m); }
    if (/^(host|host-context|-webkit-any|any)$/.test(t.name)) return null;
    return [0, 1, 0];
  }
  function spec(sel) {
    const cs = compounds(sel); if (!cs) return null; let s = [0, 0, 0];
    for (const c of cs) { const ts = tokens(c.text); if (!ts) return null; for (const t of ts) { const v = specTok(t); if (!v) return null; s = add(s, v); } }
    return s;
  }
  const pad = m => ':not(#k7p)'.repeat(m[0]) + ':not(.k7p)'.repeat(m[1]) + ':not(k7p)'.repeat(m[2]);
  const MAX_ALTS = 48;

  /* one complex selector -> list of complex selectors that together match the same elements with the same specificity */
  const named = ts => ts.some(t => t.k === 'id' || t.k === 'class' || t.k === 'attr' || t.k === 'type');
  const multi = ts => ts.findIndex(t => t.k === 'pc' && (t.name === 'is' || t.name === 'where') && t.args != null && splitList(t.args).length > 1);
  const glue = (cs, i) => i ? (cs[i].comb === ' ' ? ' ' : ' ' + cs[i].comb + ' ') : (cs[i].comb && cs[i].comb !== ' ' ? cs[i].comb + ' ' : '');
  function expand(sel, depth) {
    const cs = compounds(sel); if (!cs || !cs.length) return [sel];
    let ci = cs.length - 1, ts = tokens(cs[ci].text); if (!ts) return [sel];
    /* the subject part (before a pseudo-element) */
    const peAt = ts.findIndex(t => t.k === 'pe'), subj = peAt < 0 ? ts : ts.slice(0, peAt);
    if (named(subj)) return [sel];   // already filed under a name
    let at = multi(subj);
    if (at < 0) {
      /* a bare * subject ("everything inside X", drop-gorge.css: `… body :is(.finnovation-ui .fi-copy, …) *`): split the multi-argument :is()
         just before it like the others (same matches; this does NOT narrow the restyle: a * subject restyles the whole document either way) */
      if (cs.length < 2 || subj.some(t => t.k !== '*')) return [sel];
      ci = cs.length - 2; ts = tokens(cs[ci].text); if (!ts || ts.some(t => t.k === 'pe') || named(ts)) return [sel];
      at = multi(ts); if (at < 0) return [sel];
    }
    const T = ts[at], args = splitList(T.args); if (args.some(a => !a)) return [sel];
    const M = T.name === 'is' ? maxOf(args) : [0, 0, 0]; if (!M) return [sel];
    const alts = [];
    for (const a of args) {
      const sub = depth < 3 ? expand(a, depth + 1) : [a]; const sa = spec(a); if (!sa) return [sel];
      for (const s of sub) {
        if (T.name === 'where') alts.push(':where(' + s + ')');
        else if (sub.length === 1 && s === a && sa[0] === M[0] && sa[1] === M[1] && sa[2] === M[2]) alts.push(':is(' + a + ')');
        else alts.push(':where(' + s + ')' + pad(M));
      }
      if (alts.length > MAX_ALTS) return [sel];
    }
    /* rebuild: the compounds before ci, compound ci with T replaced, the compounds after it */
    const before = cs.slice(0, ci).map((c, i) => glue(cs, i) + c.text).join('');
    const after = cs.slice(ci + 1).map((c, i) => glue(cs, ci + 1 + i) + c.text).join('');
    const head = ts.slice(0, at).map(t => t.text).join(''), tail = ts.slice(at + 1).map(t => t.text).join('');
    return alts.map(x => before + glue(cs, ci) + head + x + tail + after);
  }
  /* P1 (second pass): rise-ui.css `#fiWorld :is(…, [class*="meta"] > span)`. A [class*=…] ancestor makes EVERY class change on ANY element
     restyle the spans under it (14–22 ms per body class flip). The page has four classes containing "meta" (the page, copy-motion.js,
     site-sections.js, flow2-hud.js, studio-forest-layer.js); each alternative `.X > span` has the same specificity (0,1,1). Proof hook
     __O7K__.metaCheck(): elements whose class attribute contains "meta" without one of these classes (must be none). */
  const META = ['fiwo-strategy-meta', 'site-card-meta', 'flow2-route-meta', 'studio-trees-meta'], MS = '[class*="meta"] > span';
  S.metaCheck = () => [...document.querySelectorAll('[class*="meta"]')].filter(e => !META.some(c => e.classList.contains(c))).map(e => e.tagName + '.' + String(e.className).slice(0, 60));
  function transform(text) {
    if (!text || /:has\(|&|:-webkit-any\(|:host/.test(text)) return null;
    const list = splitList(text); let changed = false; const out = [];
    for (const sel of list) { const e = expand(sel, 0); if (e.length !== 1 || e[0] !== sel) changed = true; out.push(...e); }
    if (SECOND && text.includes(MS)) {
      const o2 = []; for (const x of out) { if (!x.includes(MS)) { o2.push(x); continue; } changed = true; S.p1++; for (const c of META) o2.push(x.split(MS).join('.' + c + ' > span')); }
      return o2.join(', ');
    }
    return changed ? out.join(', ') : null;
  }
  S.transform = transform; S.spec = spec; S._ = { splitList, compounds, tokens };
  /* proof hook: S.use(false) puts every rewritten rule back to its original selector, S.use(true) re-applies (same rule objects, same places) */
  S.use = on => { let n = 0; for (const [o, t, r] of S.pairs) { if (!r) continue; r.selectorText = on ? t : o; n++; } for (const f of S.ops) f(on); return n; };

  /* ---- apply to sheets */
  const done = new WeakSet();
  /* ---- SECOND PASS bookkeeping (on each rule as its file has it, before any rewrite) */
  const ORIG = new WeakMap();          // rule -> its selector as loaded
  const PE = new Set();                // rules giving pointer-events a value of their own (not none / inherit / unset)
  const P4 = [];                       // the `P * { pointer-events: none }` rules being narrowed
  const P3 = { state: [], setters: [], readers: [], el: null, vals: new Map(), on: false, dead: false };
  function look(r, rules) {
    const st = r.style; if (!st) return false;
    const pe = st.getPropertyValue('pointer-events').trim();
    if (pe && pe !== 'none' && pe !== 'inherit' && pe !== 'unset') PE.add(r);
    if (st.getPropertyValue('--ui-panel') !== '') {
      if (!r.parentRule && (r.selectorText === 'body.is-world-dark .finnovation-ui' || r.selectorText === 'body.is-watershed .finnovation-ui')) P3.state.push(r); else P3.setters.push(r);
    }
    if (r.cssText.includes('var(--ui-panel')) P3.readers.push(r);
    /* P4: `P * { pointer-events: none }` next to `P { pointer-events: none }` (same priority) — drop-gorge.css at the crossing */
    if (r.selectorText.endsWith(' *') && st.length === 1 && pe === 'none') {
      const P = r.selectorText.slice(0, -2), pr = st.getPropertyPriority('pointer-events');
      for (const x of rules) if (x !== r && x.style && (ORIG.get(x) || x.selectorText) === P && x.style.getPropertyValue('pointer-events').trim() === 'none' && x.style.getPropertyPriority('pointer-events') === pr) { P4.push({ r, P, old: r.selectorText, pair: null }); return true; }
    }
    return false;
  }
  function walk(rules, sheetName) {
    for (const r of rules) {
      if (r.selectorText != null && !(r.parentRule && r.parentRule.selectorText != null)) {
        ORIG.set(r, r.selectorText);
        if (SECOND) { let skip = false; try { skip = look(r, rules); } catch (e) { skip = false; } if (skip) continue; }
        let t = null; try { t = transform(r.selectorText); } catch (e) { t = null; }
        if (t) { const old = r.selectorText; r.selectorText = t; if (r.selectorText === old) { S.refused++; if (S.log.length < 40) S.log.push('refused ' + sheetName + ': ' + old.slice(0, 120)); } else { S.rules++; if (S.pairs.length < 4000) S.pairs.push([old, r.selectorText, r]); } }
      }
      if (r.cssRules && r.cssRules.length && r.selectorText == null) walk(r.cssRules, sheetName);
    }
  }
  function sheet(sh) {
    if (!sh || done.has(sh)) return; let rules; try { rules = sh.cssRules; } catch (e) { done.add(sh); S.skipped++; return; }   // other origin (fonts)
    if (!rules) return; done.add(sh); const t0 = performance.now();
    walk(rules, sh.href ? sh.href.split('/').pop().split('?')[0] : 'style'); S.sheets++;
    if (SECOND) { try { p3check(); } catch (e) { S.log.push('p3 error ' + e.message); } try { p4build(); } catch (e) { S.log.push('p4 error ' + e.message); } }
    S.ms += performance.now() - t0;
  }

  /* P3 (second pass): site-layout.css `body.is-world-dark .finnovation-ui { …; --ui-panel }` and `body.is-watershed .finnovation-ui {…}`.
     Only two rules READ --ui-panel (`.fi-header-actions button { background }`, `.fi-footer button:hover { background }`), but the variable
     sits on .finnovation-ui, so each body flip restyled its whole subtree (~600 elements) for no visible change. The two state values move
     onto the readers (same values, same order between them); the canyon override on .fi-header / .fi-rail, which a reader inherits from a
     nearer ancestor, is copied onto the readers too with a higher specificity ((0,4,1) over (0,3,2)) so it still wins. Non-readers then keep
     the base --ui-panel (a variable they never use; allowed by the brief). If any other rule sets or reads --ui-panel, P3 stays off. */
  const READERS = ['.fi-header-actions button', '.fi-footer button:hover'];
  const CANYON = '.finnovation-ui[data-scene="canyon"] .fi-header, .finnovation-ui[data-scene="canyon"] .fi-rail';
  const RD = s => s + ' .fi-header-actions button, ' + s + ' .fi-footer button';
  function p3set(on) {
    if (!P3.el) return; P3.el.sheet.disabled = !on;
    for (const r of P3.state) { const [v, pr] = P3.vals.get(r); if (on) r.style.removeProperty('--ui-panel'); else r.style.setProperty('--ui-panel', v, pr); }
  }
  function p3check() {
    if (P3.dead) return;
    const bad = P3.readers.some(r => r.parentRule || !READERS.includes(r.selectorText)) || P3.readers.length > 2 || P3.state.length > 2 ||
      /* other setters must carry an id in every selector (#ru-chrome's own buttons): on their element they outrank the reader rules below */
      P3.setters.some(r => r.parentRule || (r.selectorText !== '.finnovation-ui' && r.selectorText !== CANYON && !splitList(r.selectorText).every(x => { const z = spec(x.trim()); return z && z[0] >= 1; }))) ||
      [...P3.state, ...P3.setters].some(r => r.style.getPropertyPriority('--ui-panel'));
    if (bad) { if (P3.on) p3set(false); P3.on = false; P3.dead = true; S.p3 = 'off (unexpected reader or setter)'; S.p3why = { readers: P3.readers.map(r => r.selectorText), setters: P3.setters.map(r => r.selectorText), state: P3.state.map(r => r.selectorText) }; return; }
    const cz = P3.setters.find(r => r.selectorText === CANYON);
    if (P3.on || P3.state.length !== 2 || P3.readers.length !== 2 || !cz) return;
    let css = '';
    for (const r of P3.state) { const v = r.style.getPropertyValue('--ui-panel'); P3.vals.set(r, [v, '']); css += RD(r.selectorText) + ' { --ui-panel: ' + v + '; }\n'; }
    css += splitList(CANYON).map(x => RD(x.trim())).join(', ') + ' { --ui-panel: ' + cz.style.getPropertyValue('--ui-panel') + '; }\n';
    const el = P3.el = document.createElement('style'); el.id = 'o7k-p3'; el.textContent = css; (document.head || html).appendChild(el); done.add(el.sheet);
    p3set(true); P3.on = true; S.p3 = 'on'; S.ops.push(on => { if (P3.on) p3set(on); });
  }

  /* P4 (second pass): drop-gorge.css `…[data-xs-gorge] body :is(<containers>) * { pointer-events: none !important }`. A * subject restyles the
     whole document (~2500 elements) at the crossing. pointer-events is inherited and the containers themselves already get none from the rule
     right above it (`…:is(<containers>) { pointer-events: none !important }`), so inside them only an element that gives pointer-events a value
     of its own (a rule with a value other than none / inherit / unset, an inline style, an SVG pointer-events attribute) can end up different;
     everything else inherits none. The * becomes :where(<each such rule's selector>) (same specificity: :where counts 0). Rebuilt when a sheet
     with such rules arrives or one of them is rewritten. If a selector can't be checked, the rule stays as the file has it. */
  let p4sig = '', p4dead = false; const probe = document.createElement('div');
  function p4build() {
    if (!P4.length || p4dead) return;
    const own = new Set(P4.map(t => t.r)), parts = new Set();
    for (const r of PE) { if (own.has(r)) continue; let txt = null; try { txt = r.selectorText; } catch (e) { txt = null; } if (!txt) continue;
      for (const x of splitList(txt)) { const t = x.trim(); if (t && !t.includes('::')) parts.add(t); } }
    parts.add('[style*="pointer-events"]'); parts.add('[pointer-events]');
    const list = [...parts], sig = list.join('\n'); if (sig === p4sig) return;
    for (const x of list) { try { probe.matches(x); } catch (e) { p4dead = true; S.log.push('p4 off, selector not checkable: ' + x.slice(0, 100)); for (const t of P4) if (t.pair) { t.r.selectorText = t.old; t.pair[1] = t.old; } S.p4 = 'off'; return; } }
    for (const t of P4) {
      const nt = list.map(x => t.P + ' :where(' + x + ')').join(', '), before = t.r.selectorText; t.r.selectorText = nt;
      if (t.r.selectorText === before && before !== nt) { S.log.push('p4 refused'); continue; }
      if (!t.pair) { t.pair = [t.old, t.r.selectorText, t.r]; S.pairs.push(t.pair); } else t.pair[1] = t.r.selectorText;
    }
    p4sig = sig; S.p4 = list.length;
  }
  function scan() { for (const sh of document.styleSheets) sheet(sh); }
  S.scan = scan;
  scan();
  /* sheets added later: <link> when it has loaded, <style> at once (and again when its text is replaced: that makes a new sheet object) */
  const seen = new WeakSet();
  function node(n) {
    if (n.nodeType !== 1) return;
    if (n.tagName === 'STYLE') { sheet(n.sheet); if (!seen.has(n)) { seen.add(n); new MutationObserver(() => sheet(n.sheet)).observe(n, { childList: true, characterData: true, subtree: true }); } }
    else if (n.tagName === 'LINK' && /stylesheet/i.test(n.rel)) { if (n.sheet) sheet(n.sheet); if (!seen.has(n)) { seen.add(n); n.addEventListener('load', () => sheet(n.sheet)); } }
  }
  const mo = new MutationObserver(list => { for (const m of list) for (const n of m.addedNodes) node(n); });
  mo.observe(document.head || html, { childList: true });
  const watchBody = () => { if (document.body) { mo.observe(document.body, { childList: true }); for (const n of document.body.children) node(n); } };
  for (const n of (document.head || html).children) node(n);
  if (document.body) watchBody(); else document.addEventListener('DOMContentLoaded', () => { watchBody(); scan(); }, { once: true });
  addEventListener('load', scan, { once: true });
  /* safety net for sheets added deeper in the page: a cheap pass over document.styleSheets (already-done sheets are skipped) */
  let k = 0; const iv = setInterval(() => { scan(); if (SECOND) { try { p4build(); } catch (e) { } } if (++k >= 60) clearInterval(iv); }, 1000);
})();
