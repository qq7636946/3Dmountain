/* HOME UI · the menu (2026-12-22) · with home-ui.css
   客戶：「menu 放大直接標題就好，大英文字小中文字排版，其他留個社群連結就好，都不需要」。
   Five titles and the social link inside #fi-menu; the old menu's own markup stays in the page, hidden, and still does the work where rise-nav is off (phone).
   ?h12ui=0 = this whole layer off. */
(() => {
  "use strict";
  const html = document.documentElement, Q = new URLSearchParams(location.search);
  if (!html.hasAttribute("data-home12")) return;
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
      if (window.__RISE_NAV__?.go(m.go)) { dlg.close(); return; }
      const old = dlg.querySelector(`.fi-menu-links button[data-section="${m.old}"]`); // phone: the old row does the travelling
      old ? old.click() : dlg.close();
    });
  }
  /* the header's CONTACT button opens the same last screen as the menu's 聯繫我們 (it used to stop one chapter earlier) */
  addEventListener("click", e => { if (e.target.closest?.("#ru-chrome .ru-contact") && window.__RISE_NAV__?.go("contact")) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);

  /* the footer pills use the same straight arrow as every other button */
  function arrows() { for (const p of document.querySelectorAll("#fiWorld :is(.fiw-outro-links, .fiwo-pill) .btn-chip path")) p.setAttribute("d", "M4 10h12m-5-5 5 5-5 5"); }

  let n = 0;
  const sweep = () => { menu(); arrows(); if (++n < 40 && !(document.querySelector(".h12-menu") && document.querySelector("#fiWorld .btn-chip"))) setTimeout(sweep, 500); };
  document.body ? sweep() : addEventListener("DOMContentLoaded", sweep, { once: true });
})();
