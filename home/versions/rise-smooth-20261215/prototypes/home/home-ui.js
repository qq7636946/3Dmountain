/* HOME UI · the menu, the header's two buttons, the footer (2026-12-22) · with home-ui.css
   客戶：「menu 放大直接標題就好，大英文字小中文字排版，其他留個社群連結就好，都不需要」。
   Five titles and the social link inside #fi-menu; the old menu's own markup stays in the page, hidden, and still does the work where rise-nav is off (phone).
   ?h12ui=0 = this whole layer off. */
(() => {
  "use strict";
  const html = document.documentElement, Q = new URLSearchParams(location.search);
  if (!html.hasAttribute("data-home12")) return;
  if (Q.get("phoneLate") === "0") html.setAttribute("data-phone-late-off", ""); // phone, second half: ?phoneLate=0 = before (home-ui.src.css, @late)
  if (Q.get("h12ui") === "0") { html.setAttribute("data-h12ui-off", ""); return; }

  /* go: what rise-nav understands (2, 3 = chapters, "view" = the four strategies from above, "contact" = the last screen); old = the chapter used on phones */
  const ITEMS = [
    { en: "About", zh: "關於我們", go: 2, old: 2 },
    { en: "Investments", zh: "投資項目", go: "view", old: 1 },
    { en: "News", zh: "最新消息", go: 3, old: 3 },
    { en: "Join us", zh: "加入我們", go: "contact", old: 4 }, // no page of its own yet: opens the contact screen
    { en: "Contact", zh: "聯繫我們", go: "contact", old: 4 },
  ];
  /* the social link(s): fill in the address. An entry without one is shown but does nothing. */
  const SOCIAL = [{ label: "LinkedIn", href: "" }];

  function menu() {
    const dlg = document.getElementById("fi-menu"), shell = dlg?.querySelector(".ru-menu-shell");
    if (!shell || shell.querySelector(".h12-menu")) return;
    const nav = document.createElement("nav");
    nav.className = "h12-menu"; nav.setAttribute("aria-label", "主選單");
    nav.innerHTML = "<ol>" + ITEMS.map((m, i) => `<li style="--i:${i}"><button type="button" data-h12-go="${i}"><span class="en" lang="en">${m.en}</span><span class="zh">${m.zh}</span></button></li>`).join("") + "</ol>"
      + `<p class="social">${SOCIAL.map(s => `<a ${s.href ? `href="${s.href}" target="_blank" rel="noopener"` : 'role="link" aria-disabled="true"'}>${s.label}</a>`).join("")}</p>`;
    shell.append(nav);
    nav.addEventListener("click", e => {
      const b = e.target.closest("[data-h12-go]");
      if (!b) return;
      const m = ITEMS[+b.dataset.h12Go];
      if (window.__RISE_NAV__?.go(m.go) || !travel(m)) dlg.close(); // phone: the old row does the travelling and closes the menu itself
    });
  }
  /* one way to travel for the menu, the header and the footer; old = the chapter used on phones, where rise-nav is off */
  function travel(m) {
    if (window.__RISE_NAV__?.go(m.go)) return true;
    const old = document.querySelector(`#fi-menu .fi-menu-links button[data-section="${m.old}"]`);
    old?.click(); return !!old;
  }

  /* ---------- header: LATEST NEWS + CONTACT US (客戶：「一個聯絡我們 一個最新消息 用英文」) ---------- */
  function header() {
    const contact = document.querySelector("#ru-chrome .ru-contact");
    if (!contact || document.querySelector("#ru-chrome .ru-news")) return;
    const news = contact.cloneNode(true);
    news.className = "ru-btn ru-news"; news.removeAttribute("data-go");
    news.querySelector("span").textContent = "LATEST NEWS"; contact.querySelector("span").textContent = "CONTACT US";
    news.lang = contact.lang = "en"; news.setAttribute("aria-label", "最新消息"); contact.setAttribute("aria-label", "聯絡我們");
    news.addEventListener("click", () => travel({ go: 3, old: 3 }));
    contact.before(news);
  }

  /* ---------- footer (客戶：「footer 仿照 dashline 幾乎一模一樣，白色毛玻璃，Let's talk，文案照圖二」) ----------
     Two frosted cards over the living scene. Fill in what is empty here: an entry without an address is shown but does nothing. */
  const FOOT = {
    talk: "",                                            // Let's talk: "mailto:…" or the address of a contact page
    phone: { text: "+886 2 0000 0000", href: "" },       // stand-in number: the real one is still to come ("tel:+886…")
    place: "Taipei, Taiwan",
    legal: [{ label: "Terms of Service", href: "" }, { label: "Privacy Policy", href: "" }],
    year: "©2026",
    nav: [{ label: "About us", go: 2, old: 2 }, { label: "Investments", go: "view", old: 1 }, { label: "News", go: 3, old: 3 }, { label: "Global", go: 4, old: 4 }],
    social: [
      { label: "LinkedIn", href: "", d: "M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.13 1.45-2.13 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zm1.78 13.02H3.56V9h3.56v11.45zM21 0H3a3 3 0 0 0-3 3v18a3 3 0 0 0 3 3h18a3 3 0 0 0 3-3V3a3 3 0 0 0-3-3z" },
      { label: "Facebook", href: "", d: "M15.12 5.32H17V2.14A26.11 26.11 0 0 0 14.26 2c-2.72 0-4.58 1.66-4.58 4.7v2.62H6.61v3.56h3.07V22h3.68v-9.12h3.06l.46-3.56h-3.52V7.05c0-1.05.28-1.73 1.76-1.73Z" },
      { label: "X", href: "", d: "M18.9 1.15h3.68l-8.04 9.19L24 22.85h-7.4l-5.8-7.59-6.64 7.59H.47l8.6-9.84L0 1.15h7.59l5.25 6.94zM17.61 20.64h2.04L6.49 3.24H4.3z" },
    ],
  };
  if (Q.get("foot") === "white") html.dataset.h12foot = "white";
  const link = (cls, href, inner, more = "") => `<a class="${cls}" ${href ? `href="${href}"${/^https?:/.test(href) ? ' target="_blank" rel="noopener"' : ""}` : 'role="link" aria-disabled="true"'} ${more}>${inner}</a>`;

  function footer() {
    const foot = document.querySelector("#fiWorld .fiw-footer"), mark = foot?.querySelector(".fiw-sign svg path") && foot.querySelector(".fiw-sign svg").innerHTML;
    if (!foot || !mark || foot.querySelector(".hf")) return;
    const box = document.createElement("div");
    box.className = "hf"; box.lang = "en";
    box.innerHTML = `<div class="hf-card hf-main">
        <p class="hf-next"><i aria-hidden="true"><svg viewBox="610 286 137 165">${mark}</svg></i>Next step</p>
        ${link("hf-talk", FOOT.talk, `<strong>Let’s talk</strong><span class="hf-go" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M3 12h18M13 4l8 8-8 8"/></svg></span>`)}
        <div class="hf-info">
          <p class="hf-reach">${link("hf-l", FOOT.phone.href, FOOT.phone.text)}<span>${FOOT.place}</span></p>
          <div class="hf-legal">${FOOT.legal.map(l => link("hf-l", l.href, l.label)).join("")}<button type="button" class="hf-l hf-credits-open" aria-expanded="false">Credits</button><span>${FOOT.year}</span><div class="hf-credits" hidden></div></div>
        </div>
      </div>
      <div class="hf-card hf-bar">
        <nav aria-label="網站導覽">${FOOT.nav.map((n, i) => `<button type="button" class="hf-l" data-hf-go="${i}">${n.label}</button>`).join("")}</nav>
        <p class="hf-social">${FOOT.social.map(s => link("", s.href, `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${s.d}"/></svg>`, `aria-label="${s.label}"`)).join("")}</p>
      </div>`;
    /* the 3D models' licence lines (CC BY: they must stay on the page); rise-end-ui.js still rewrites the first one in place */
    const lines = foot.querySelector(".fiw-legalline"), pane = box.querySelector(".hf-credits"), open = box.querySelector(".hf-credits-open");
    if (lines) pane.append(lines); else open.remove();
    const show = on => { pane.hidden = !on; open.setAttribute("aria-expanded", String(on)); };
    open.addEventListener("click", e => { e.stopPropagation(); show(pane.hidden); });
    box.addEventListener("click", e => {
      if (!pane.hidden && !pane.contains(e.target)) show(false);
      const b = e.target.closest("[data-hf-go]"); if (b) travel(FOOT.nav[+b.dataset.hfGo]);
    });
    addEventListener("keydown", e => { if (e.key === "Escape") show(false); });
    foot.append(box); foot.classList.add("has-hf");
    /* on screen: the words come in, the chapter bar at the left makes room for the card, the water trail of the mouse goes quiet behind the glass */
    if ("IntersectionObserver" in window) {
      box.classList.add("is-armed");
      const main = box.querySelector(".hf-main"), side = document.querySelector("#fiWorld .fiwp-progress"); // "OUR PRINCIPLES" hangs below its section
      new IntersectionObserver(es => { const r = es[es.length - 1].intersectionRatio; box.classList.toggle("is-in", r > .35); for (const e of document.querySelectorAll("#sb-bar, #ru-chrome .ru-sound")) e.classList.toggle("hf-away", r > .2); side?.classList.toggle("hf-away", r > .02); if (window.__CURSOR_ALL__) window.__CURSOR_ALL__.calm = r > .35 ? 0 : 1; if (r < .05) show(false); }, { threshold: [0, .02, .03, .05, .2, .21, .35, .36, .6] }).observe(main);
    }
  }

  /* the header's CONTACT button opens the same last screen as the menu's 聯繫我們 (it used to stop one chapter earlier) */
  addEventListener("click", e => { if (e.target.closest?.("#ru-chrome .ru-contact") && window.__RISE_NAV__?.go("contact")) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);

  /* the footer pills use the same straight arrow as every other button */
  function arrows() { for (const p of document.querySelectorAll("#fiWorld :is(.fiw-outro-links, .fiwo-pill) .btn-chip path")) p.setAttribute("d", "M4 10h12m-5-5 5 5-5 5"); }

  let n = 0;
  const sweep = () => { menu(); header(); footer(); arrows(); if (++n < 40 && !(document.querySelector(".h12-menu") && document.querySelector("#fiWorld .btn-chip") && document.querySelector("#ru-chrome .ru-news") && document.querySelector("#fiWorld .hf"))) setTimeout(sweep, 500); };
  document.body ? sweep() : addEventListener("DOMContentLoaded", sweep, { once: true });
})();
