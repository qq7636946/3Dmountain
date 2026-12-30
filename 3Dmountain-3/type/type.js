/* 後台打了字型小檔裡沒有的字：只向 Google 要那幾個字（幾 KB），字的樣子才會一致。平常什麼都不做（2026-12-30） */
(function (d) {
  try {
    var R = [], has, miss = {}, c, k, L = d.querySelectorAll("[data-name],[data-name-zh],[data-words]"), t = "", i, W = d.createTreeWalker(d.body, 4), n;
    d.fonts.forEach(function (f) { if (/Noto Sans TC/.test(f.family)) f.unicodeRange.split(",").forEach(function (r) { r = r.trim().slice(2).split("-"); R.push([parseInt(r[0], 16), parseInt(r[1] || r[0], 16)]); }); });
    if (!R.length) return;
    while ((n = W.nextNode())) if (!/^(SCRIPT|STYLE|TEMPLATE|NOSCRIPT)$/.test(n.parentNode.nodeName)) t += n.data;   /* 程式裡的註解不算 */
    for (i = 0; i < L.length; i++) t += (L[i].dataset.name || "") + (L[i].dataset.nameZh || "") + (L[i].dataset.words || "");
    has = function (n) { for (var j = 0; j < R.length; j++) if (n >= R[j][0] && n <= R[j][1]) return 1; };
    for (c of t) { k = c.codePointAt(0); if (k > 0x2e7f && !has(k)) miss[c] = 1; }
    miss = Object.keys(miss).join(""); if (!miss) return;
    var l = d.createElement("link"); l.rel = "stylesheet"; l.media = "print"; l.onload = function () { l.media = "all"; };
    l.href = "https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@400..600&display=swap" + (miss.length > 700 ? "" : "&text=" + encodeURIComponent(miss)); d.head.appendChild(l);
  } catch (e) { }
})(document);
