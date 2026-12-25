/* 山谷地圖・背景解包（2026-12-24）
   在另一條執行緒把 land/pack.py 壓好的檔案解開：三角形、樹、岸線、圖片，整理成可以直接交給顯示卡的樣子。
   大圖切成一條一條送出去，主執行緒放好一條才要下一條，載入時畫面不會停。 */
const LEVEL_CELLS = 1024;                                    /* 地面高度圖的邊長 */
const get = async u => { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return r; };
const inflate = async u => new Response((await get(u)).body.pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
const picture = async u => createImageBitmap(await (await get(u)).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
function pixels(im, w, h) { const c = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true }); c.imageSmoothingQuality = 'medium'; c.drawImage(im, 0, 0, w, h); return c.getImageData(0, 0, w, h).data; }

/* ---------- 三角形：照 pack.py 的順序走一遍，每個位元說「這一塊要不要再對半切」---------- */
function land(buf) {
  const h = new Uint32Array(buf, 0, 8), f = new Float32Array(buf, 32, 4), N = h[1], TILE = h[2], nB = h[4], nV = h[5], nT = h[7], Q = f[0], T = (N - 1) / TILE;
  const bits = new Uint8Array(buf, 48, nB), vb = new Uint8Array(buf, 48 + nB, h[6]); let vp = 0, bp = 0, nv = 0, nt = 0;
  const next = () => { let v = 0, s = 0, b; do { b = vb[vp++]; v |= (b & 127) << s; s += 7; } while (b & 128); return (v >>> 1) ^ -(v & 1); };
  const at = new Int32Array(N * N), VX = new Uint16Array(nV), VZ = new Uint16Array(nV), VH = new Int32Array(nV), tri = new Uint32Array(nT * 3), start = new Uint32Array(T * T + 1);
  const put = (i, j, v) => { VX[nv] = i; VZ[nv] = j; VH[nv] = v; at[j * N + i] = ++nv; };
  for (let j = 0; j < N; j += TILE) for (let i = 0; i < N; i += TILE) put(i, j, next());
  const st = new Int32Array(64 * 6);
  for (let tj = 0; tj < T; tj++) for (let ti = 0; ti < T; ti++) {
    const x = ti * TILE, y = tj * TILE, X = x + TILE, Y = y + TILE, o = ((ti + tj) & 1) === 0; start[tj * T + ti] = nt;
    for (let k = 0; k < 2; k++) {
      st.set(o ? (k ? [X, Y, x, y, x, Y] : [x, y, X, Y, X, y]) : (k ? [x, Y, X, y, x, y] : [X, y, x, Y, X, Y]), 0);
      for (let top = 0; top >= 0;) {
        const p = top * 6, ax = st[p], ay = st[p + 1], bx = st[p + 2], by = st[p + 3], cx = st[p + 4], cy = st[p + 5]; top--;
        let split = 0; if (Math.abs(ax - cx) + Math.abs(ay - cy) > 1) { split = (bits[bp >> 3] >> (bp & 7)) & 1; bp++; }
        if (!split) { tri[nt * 3] = at[ay * N + ax] - 1; tri[nt * 3 + 1] = at[by * N + bx] - 1; tri[nt * 3 + 2] = at[cy * N + cx] - 1; nt++; continue; }
        const mx = (ax + bx) >> 1, my = (ay + by) >> 1, m = my * N + mx; if (!at[m]) put(mx, my, next() + ((VH[at[ay * N + ax] - 1] + VH[at[by * N + bx] - 1]) >> 1));
        let q = ++top * 6; st[q] = bx; st[q + 1] = by; st[q + 2] = cx; st[q + 3] = cy; st[q + 4] = mx; st[q + 5] = my;
        q = ++top * 6; st[q] = cx; st[q + 1] = cy; st[q + 2] = ax; st[q + 3] = ay; st[q + 4] = mx; st[q + 5] = my;
      }
    }
  }
  start[T * T] = nt;
  /* 斜率：每個角把周圍三角形的方向加起來 */
  const cell = f[3] / N, NX = new Float32Array(nV), NY = new Float32Array(nV), NZ = new Float32Array(nV);
  for (let t = 0; t < nt; t++) { const a = tri[t * 3], b = tri[t * 3 + 1], c = tri[t * 3 + 2], x1 = (VX[b] - VX[a]) * cell, x2 = (VX[c] - VX[a]) * cell, z1 = (VZ[b] - VZ[a]) * cell, z2 = (VZ[c] - VZ[a]) * cell, y1 = (VH[b] - VH[a]) * Q, y2 = (VH[c] - VH[a]) * Q;
    const nx = y1 * z2 - z1 * y2, ny = z1 * x2 - x1 * z2, nz = x1 * y2 - y1 * x2, w = 1 / Math.sqrt(Math.hypot(nx, ny, nz) + 1e-12);
    for (const v of [a, b, c]) { NX[v] += nx * w; NY[v] += ny * w; NZ[v] += nz * w; } }
  /* 一塊一塊分開：自己的角、自己的順序（兩位元組就夠）*/
  const loc = new Int32Array(nV), own = new Int32Array(nV).fill(-1), tiles = [];
  for (let k = 0; k < T * T; k++) {
    const a = start[k] * 3, b = start[k + 1] * 3, idx = new Uint16Array(b - a), list = []; let lo = 1e9, hi = -1e9;
    for (let i = a; i < b; i++) { const v = tri[i]; if (own[v] !== k) { own[v] = k; loc[v] = list.length; list.push(v); } idx[i - a] = loc[v]; }
    const p = new Uint16Array(list.length * 4);
    list.forEach((v, i) => { const l = 1 / Math.max(1e-9, Math.hypot(NX[v], NY[v], NZ[v])); p[i * 4] = VX[v]; p[i * 4 + 1] = VH[v]; p[i * 4 + 2] = VZ[v]; p[i * 4 + 3] = (Math.round(NX[v] * l * 127 + 128) << 8) | Math.round(NZ[v] * l * 127 + 128); lo = Math.min(lo, VH[v]); hi = Math.max(hi, VH[v]); });
    const i = k % T, j = (k / T) | 0; tiles.push({ pos: p, index: idx, box: [f[1] + (i * TILE + .5) * cell, lo * Q, f[2] + (j * TILE + .5) * cell, f[1] + ((i + 1) * TILE + .5) * cell, hi * Q, f[2] + ((j + 1) * TILE + .5) * cell] });
  }
  return { N, Q, x0: f[1], z0: f[2], size: f[3], tiles, triangles: nt, corners: nv, tri, VX, VZ, VH };
}

/* ---------- 地面高度圖：把同一組三角形畫進方格，和看到的地一模一樣；水裡是負的 ---------- */
function level(L, shore) {
  const M = LEVEL_CELLS, H = new Float32Array(M * M), k = M / L.N, { tri, VX, VZ, VH, Q } = L;
  for (let t = 0; t < tri.length; t += 3) {
    const a = tri[t], b = tri[t + 1], c = tri[t + 2], ax = (VX[a] + .5) * k - .5, ay = (VZ[a] + .5) * k - .5, bx = (VX[b] + .5) * k - .5, by = (VZ[b] + .5) * k - .5, cx = (VX[c] + .5) * k - .5, cy = (VZ[c] + .5) * k - .5;
    const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 1e-4)), x1 = Math.min(M - 1, Math.floor(Math.max(ax, bx, cx) + 1e-4)), y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 1e-4)), y1 = Math.min(M - 1, Math.floor(Math.max(ay, by, cy) + 1e-4)); if (x0 > x1 || y0 > y1) continue;
    const D = 1 / ((by - cy) * (ax - cx) + (cx - bx) * (ay - cy)), ha = VH[a] * Q, hb = VH[b] * Q, hc = VH[c] * Q;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) * D, v = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) * D, w = 1 - u - v; if (u >= -1e-3 && v >= -1e-3 && w >= -1e-3) H[y * M + x] = u * ha + v * hb + w * hc; }
  }
  const S = new Float32Array(M * M);
  for (let i = 0; i < M * M; i++) { const e = (shore[i * 4] - 128) / 127, d = S[i] = .16 * e / Math.max(.05, 1.25 - Math.abs(e)); if (d < 0) H[i] = -Math.min(.16, .012 + .3 * -d); }
  const half = new Uint16Array(M * M), F = new Float32Array(1), I = new Uint32Array(F.buffer);
  for (let i = 0; i < M * M; i++) { F[0] = H[i]; const b = I[0], e = (b >>> 23) & 255; half[i] = (b >>> 16 & 0x8000) | (e < 103 ? 0 : e < 113 ? ((b & 0x7fffff) | 0x800000) >> (126 - e) : ((e - 112) << 10) + ((b >>> 13) & 1023) + ((b >>> 12) & 1)); }
  return { M, H, half, shore: S };
}

/* ---------- 樹：沿著一條繞滿整片地的線存，解開後分成方塊，每塊裡的順序打散（取前面一部分就是平均變稀）---------- */
function trees(buf, L, G, mask, tone, TW) {
  const h = new Uint32Array(buf, 0, 4), s = new Float32Array(buf, 16, 2), n = h[1], K = h[2], M = 1 << K, vb = new Uint8Array(buf, 24, h[3]), sz = new Uint8Array(buf, 24 + h[3]), C = Math.ceil(L.size / TW - 1e-6), g = G.M, TT = Math.sqrt(tone.length / 4) | 0;
  const PX = new Float32Array(n), PZ = new Float32Array(n), home = new Uint16Array(n), count = new Uint32Array(C * C); let d = 0, vp = 0;
  for (let i = 0; i < n; i++) {
    let v = 0, sh = 0, b; do { b = vb[vp++]; v |= (b & 127) << sh; sh += 7; } while (b & 128); d += v;
    let t = d, x = 0, y = 0; for (let q = 1; q < M; q <<= 1) { const rx = 1 & (t >> 1), ry = 1 & (t ^ rx); if (!ry) { if (rx) { x = q - 1 - x; y = q - 1 - y; } const w = x; x = y; y = w; } x += q * rx; y += q * ry; t = Math.floor(t / 4); }
    PX[i] = L.x0 + (x + .5) / M * L.size; PZ[i] = L.z0 + (y + .5) / M * L.size; const k = home[i] = Math.min(C - 1, ((PZ[i] - L.z0) / TW) | 0) * C + Math.min(C - 1, ((PX[i] - L.x0) / TW) | 0); count[k]++;
  }
  const lists = Array.from(count, c => new Uint32Array(c)), fill = new Uint32Array(C * C), out = []; for (let i = 0; i < n; i++) lists[home[i]][fill[home[i]]++] = i;
  let seed = 20261224; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const bil = (A, x, z) => { const u = Math.min(g - 1.001, Math.max(0, (x - L.x0) / L.size * g - .5)), v = Math.min(g - 1.001, Math.max(0, (z - L.z0) / L.size * g - .5)), i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * g + i; return (A[o] * (1 - a) + A[o + 1] * a) * (1 - b) + (A[o + g] * (1 - a) + A[o + g + 1] * a) * b; };
  for (const list of lists) { const m = list.length; if (!m) continue;
    for (let i = m - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0, w = list[i]; list[i] = list[j]; list[j] = w; }
    const p = new Uint16Array(m * 4), c = new Uint8Array(m * 4), e = new Uint8Array(m * 4), f = new Int8Array(m * 4), box = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; let big = 0;
    for (let i = 0; i < m; i++) { const q = list[i], x = PX[q], z = PZ[q], y = Math.max(0, bil(G.H, x, z)), size = (sz[q >> 1] >> ((q & 1) << 2)) & 15, D = .05;
      p[i * 4] = Math.round((x - L.x0) / L.size * 65535); p[i * 4 + 1] = Math.round(y / 2 * 65535); p[i * 4 + 2] = Math.round((z - L.z0) / L.size * 65535); p[i * 4 + 3] = (size * 17 << 8) | ((rnd() * 256) | 0); big = Math.max(big, size);
      const mi = (Math.min(g - 1, ((z - L.z0) / L.size * g) | 0) * g + Math.min(g - 1, ((x - L.x0) / L.size * g) | 0)) * 4, ti = (Math.min(TT - 1, ((z - L.z0) / L.size * TT) | 0) * TT + Math.min(TT - 1, ((x - L.x0) / L.size * TT) | 0)) * 4;
      c[i * 4] = tone[ti]; c[i * 4 + 1] = tone[ti + 1]; c[i * 4 + 2] = tone[ti + 2]; c[i * 4 + 3] = mask[mi + 2];
      const gx = bil(G.shore, x + D, z) - bil(G.shore, x - D, z), gz = bil(G.shore, x, z + D) - bil(G.shore, x, z - D), l = 1 / Math.max(1e-6, Math.hypot(gx, gz)); e[i * 4] = Math.round(-gx * l * 127 + 128); e[i * 4 + 1] = Math.round(-gz * l * 127 + 128); e[i * 4 + 2] = Math.min(255, (i / m * 256) | 0); e[i * 4 + 3] = mask[mi + 1];
      const E = .02, sx = (Math.max(0, bil(G.H, x + E, z)) - Math.max(0, bil(G.H, x - E, z))) / (2 * E), sz2 = (Math.max(0, bil(G.H, x, z + E)) - Math.max(0, bil(G.H, x, z - E))) / (2 * E); f[i * 4] = Math.max(-127, Math.min(127, Math.round(sx * 63))); f[i * 4 + 1] = Math.max(-127, Math.min(127, Math.round(sz2 * 63))); f[i * 4 + 2] = (rnd() * 254 - 127) | 0; f[i * 4 + 3] = (rnd() * 254 - 127) | 0;
      box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.min(box[2], z); box[3] = Math.max(box[3], x); box[4] = Math.max(box[4], y); box[5] = Math.max(box[5], z); }
    out.push({ p, c, e, f, n: m, box }); }
  return { tiles: out, n, s0: s[0], s1: s[1] };
}

/* ---------- 流程 ---------- */
let go = null; const ask = () => new Promise(r => (go = r));
async function strips(name, im, rows) {
  const w = im.width, h = im.height; postMessage({ type: 'open', name, w, h });
  for (let y = 0; y < h; y += rows) { const n = Math.min(rows, h - y), s = await createImageBitmap(im, 0, y, w, n), wait = ask(); postMessage({ type: 'strip', name, y, n, last: y + n >= h, im: s }, [s]); await wait; }
  im.close();
}
self.onmessage = async ({ data }) => {
  if (data.type === 'next') { const f = go; go = null; f?.(); return; }
  try {
    const { base, tier, tile, bust = '' } = data, U = f => base + f + bust, half = tier < 1 ? '-half' : '', T0 = performance.now(), log = {}, at = k => { log[k] = Math.round(performance.now() - T0); };
    const colour = picture(U('color' + half + '.webp')), centre = picture(U('centre' + (tier < 2 ? '-half' : '') + '.webp')).catch(() => null), detail = picture(U('detail.webp'));
    const [a, b, s, m] = await Promise.all([inflate(U('land.bin')), inflate(U('trees.bin')), picture(U('shore.webp')), picture(U('mask.webp'))]); at('files');
    const L = land(a); at('land'); const G = level(L, pixels(s, LEVEL_CELLS, LEVEL_CELLS)); at('level');
    const moveL = L.tiles.flatMap(t => [t.pos.buffer, t.index.buffer]);
    postMessage({ type: 'land', N: L.N, Q: L.Q, x0: L.x0, z0: L.z0, size: L.size, tiles: L.tiles, triangles: L.triangles, corners: L.corners, M: G.M, half: G.half }, [...moveL, G.half.buffer]);
    const c = await colour; at('colour'); const R = trees(b, L, G, pixels(m, LEVEL_CELLS, LEVEL_CELLS), pixels(c, 512, 512), tile); at('trees');
    postMessage({ type: 'trees', tiles: R.tiles, n: R.n, s0: R.s0, s1: R.s1, H: G.H }, [...R.tiles.flatMap(t => [t.p.buffer, t.c.buffer, t.e.buffer, t.f.buffer]), G.H.buffer]);
    await strips('shore', s, 1024); await strips('mask', m, 1024); await strips('detail', await detail, 1024); await strips('colour', c, 256); at('base');
    postMessage({ type: 'base', log });
    const f = await centre; if (f) { at('centre'); await strips('centre', f, 192); } postMessage({ type: 'end', centre: !!f, log });
  } catch (e) { postMessage({ type: 'fail', error: String((e && e.stack) || e) }); }
};
