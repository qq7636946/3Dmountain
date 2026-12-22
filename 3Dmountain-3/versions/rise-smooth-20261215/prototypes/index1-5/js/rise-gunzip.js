/* gzip -> bytes (RFC 1951) for iOS before 16.4, which has no DecompressionStream. Loaded only when it is needed: home/phone-logo.js and, on phones, rise-logo-lite.js. */
export function gunzip(s) {
  let p = 10, b = 0, c = 0, o = 0; const f = s[3], n = s.length;
  if (f & 4) p += 2 + (s[p] | s[p + 1] << 8); if (f & 8) while (s[p++]); if (f & 16) while (s[p++]); if (f & 2) p += 2;
  const out = new Uint8Array(s[n - 4] | s[n - 3] << 8 | s[n - 2] << 16 | s[n - 1] << 24);
  const bits = k => { while (c < k) { b |= s[p++] << c; c += 8; } const v = b & (1 << k) - 1; b >>>= k; c -= k; return v; };
  const tree = L => { const cnt = new Uint16Array(16), off = new Uint16Array(16), sym = new Uint16Array(L.length); for (const l of L) cnt[l]++; cnt[0] = 0; for (let i = 1; i < 16; i++) off[i] = off[i - 1] + cnt[i - 1]; L.forEach((l, i) => { if (l) sym[off[l]++] = i; }); return { cnt, sym }; };
  const next = t => { let code = 0, first = 0, at = 0; for (let l = 1; l < 16; l++) { code |= bits(1); const k = t.cnt[l]; if (code - k < first) return t.sym[at + code - first]; at += k; first = first + k << 1; code <<= 1; } throw new Error("logo file: bad data"); };
  const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LX = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
  const DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], ORD = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
  for (let last = 0; !last;) {
    last = bits(1); const type = bits(2);
    if (type === 0) { b = c = 0; const len = s[p] | s[p + 1] << 8; p += 4; out.set(s.subarray(p, p + len), o); o += len; p += len; continue; }
    let lt, dt;
    if (type === 1) { const L = new Array(288); for (let i = 0; i < 288; i++) L[i] = i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8; lt = tree(L); dt = tree(new Array(30).fill(5)); }
    else {
      const nl = bits(5) + 257, nd = bits(5) + 1, nc = bits(4) + 4, C = new Array(19).fill(0); for (let i = 0; i < nc; i++) C[ORD[i]] = bits(3);
      const ct = tree(C), L = []; while (L.length < nl + nd) { const k = next(ct); if (k < 16) L.push(k); else { const v = k === 16 ? L[L.length - 1] : 0; let r = k === 16 ? 3 + bits(2) : k === 17 ? 3 + bits(3) : 11 + bits(7); while (r--) L.push(v); } }
      lt = tree(L.slice(0, nl)); dt = tree(L.slice(nl));
    }
    for (;;) { const k = next(lt); if (k < 256) out[o++] = k; else if (k === 256) break; else { let len = LB[k - 257] + bits(LX[k - 257]); const d = next(dt), back = DB[d] + bits(d < 2 ? 0 : (d >> 1) - 1); while (len--) { out[o] = out[o - back]; o++; } } }
  }
  return out;
}
