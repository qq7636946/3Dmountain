/* 地形工人（背景執行）：下載 world.bin → 解開 → 每張貼圖一份頂點和三角形（2026-12-26）
   三種存法都認得：原本的（每點 12 位元組）、enc:1 和 enc:2（dev-pack.py 壓過的，小很多）
   回：{org:[x,y,z],step,pages:[{page,vert:Uint16Array(x,y,z,法線,u,v),index,chunks:[{start,count,box,p}]}]} */
/* 河口岸邊兩塊懸空的碎石（新的鏡頭看得到，像水上的黑點）：整塊拿掉；旁邊剛好露出水面的一小塊地往下壓 */
const LOOSE = [[20.16, -.47, -42.45, 21.48, .47, -41.61], [20.78, -.12, -45.73, 21.51, .26, -45.16]], SHOAL = [20.2, -.32, -43.9, 21.62, .2, -41.2], sunk = new Set();
function tidy(q, g) { const I = q.index, V = q.vert; for (const c of q.chunks) for (const b of LOOSE) { const x = c.box; if (x[0] > b[3] || x[3] < b[0] || x[1] > b[4] || x[4] < b[1] || x[2] > b[5] || x[5] < b[2]) continue;
    for (let i = c.start, e = c.start + c.count; i < e; i += 3) { let all = true; for (let j = 0; j < 3 && all; j++) for (let k = 0; k < 3; k++) { const w = g.org[k] + g.step * V[I[i + j] * 6 + k]; if (w < b[k] || w > b[k + 3]) all = false; } if (all) I[i + 1] = I[i + 2] = I[i]; } }
    for (const c of q.chunks) { const b = SHOAL, x = c.box; if (x[0] > b[3] || x[3] < b[0] || x[1] > b[4] || x[4] < b[1] || x[2] > b[5] || x[5] < b[2]) continue; for (let i = c.start, e = c.start + c.count; i < e; i++) { const v = I[i] * 6, id = q.page + "/" + v; if (sunk.has(id)) continue; let all = true; for (let k = 0; k < 3; k++) { const w = g.org[k] + g.step * V[v + k]; if (w < b[k] || w > b[k + 3]) all = false; } if (all) { sunk.add(id); V[v + 1] = Math.max(0, V[v + 1] - Math.round(.34 / g.step)); } } } }
/* 原本的存法：位置放回 1/256 的刻度 */
function plain(buf, chunks) { return chunks.map(c => { const q = new Uint16Array(buf, c.byte, c.nv * 6), P = new Int32Array(c.nv * 3), Q = new Uint16Array(c.nv * 2), S = c.ext.map(v => v / 65535 * 256), O = c.min.map(v => v * 256 + .5); for (let i = 0, a = 0; i < c.nv; i++, a += 6) { for (let k = 0; k < 3; k++) P[i * 3 + k] = Math.floor(q[a + k] * S[k] + O[k]); Q[i * 2] = q[a + 3]; Q[i * 2 + 1] = q[a + 4]; } return { P, Q, I: new Uint16Array(buf, c.ibyte, c.ni) }; }); }
/* enc:1（烘焙那邊直接寫出來的）：一欄一欄存跟前一個的差，低位元組和高位元組分開放 */
function columns(buf, chunks) { const B = new Uint8Array(buf), get = (at, n, cols) => { const t = n * cols, o = new Uint16Array(t); for (let c = 0, i = 0; c < cols; c++) for (let k = 0, v = 0; k < n; k++, i++) o[i] = v = v + (B[at + i] | B[at + t + i] << 8) & 65535; return o; };
  return chunks.map(c => { const n = c.nv, q = get(c.byte, n, 6), P = new Int32Array(n * 3), Q = new Uint16Array(n * 2), b = c.min.map(v => Math.round(v * 256)); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) P[i * 3 + k] = q[k * n + i] + b[k]; Q[i * 2] = q[3 * n + i]; Q[i * 2 + 1] = q[4 * n + i]; } return { P, Q, I: get(c.ibyte, c.ni, 1) }; }); }
/* enc:2：三角形一個接一個，新的點用隔壁三角形推測，檔案裡只有差值。照 dev-pack.py 的順序倒著做回來 */
function packed(buf, chunks, len) { const B = new Uint8Array(buf), at = []; let s = 0; for (const l of len) { at.push(s); s += l; } let a0 = at[0], a1 = at[1], r0 = at[2], r1 = at[3], p0 = at[4], p1 = at[5]; const xl = [at[6], at[8], at[10]], xh = [at[7], at[9], at[11]], ul = [at[12], at[14]], uh = [at[13], at[15]], F = new Int32Array(96), px = [0, 0, 0], qx = [0, 0];
  return chunks.map(c => { const P = new Int32Array(c.nv * 3), W = new Int32Array(c.nv * 2), I = new Uint32Array(c.ni), U = new Int32Array(c.nv * 3), base = c.min.map(v => Math.round(v * 256)); let nv = 0, np = 0, fn = 0;
    const vert = (kind, x, y, o) => { if (kind === 1) return nv - 1 - (B[r0++] | B[r1++] << 8);
      const l = nv - 1; for (let k = 0; k < 3; k++) px[k] = x >= 0 ? P[x * 3 + k] + P[y * 3 + k] - P[o * 3 + k] : l >= 0 ? P[l * 3 + k] : base[k]; for (let k = 0; k < 2; k++) qx[k] = x >= 0 ? W[x * 2 + k] + W[y * 2 + k] - W[o * 2 + k] : l >= 0 ? W[l * 2 + k] : 0;
      if (kind === 2) { const j = (np - 1 - (B[p0++] | B[p1++] << 8)) * 3; for (let k = 0; k < 3; k++) P[nv * 3 + k] = U[j + k]; } else { for (let k = 0; k < 3; k++) { const z = B[xl[k]++] | B[xh[k]++] << 8; U[np * 3 + k] = P[nv * 3 + k] = (px[k] + (z >> 1 ^ -(z & 1)) - base[k] + 2048 & 65535) + base[k] - 2048; } np++; }   /* 差超過 128 單位會繞一圈，繞回來 */
      for (let k = 0; k < 2; k++) { const z = B[ul[k]++] | B[uh[k]++] << 8; W[nv * 2 + k] = qx[k] + (z >> 1 ^ -(z & 1)) << 16 >> 16; } return nv++; };
    const push = (x, y, o) => { const i = (fn++ & 31) * 3; F[i] = x; F[i + 1] = y; F[i + 2] = o; };
    for (let i = 0; i < c.ni; i += 3) { const code = B[a0++], e = code & 31; if (e === 31) { const a = vert(B[a1++], -1), b = vert(B[a1++], -1), d = vert(B[a1++], -1); I[i] = a; I[i + 1] = b; I[i + 2] = d; push(b, a, d); push(d, b, a); push(a, d, b); }
      else { const j = (fn - 1 - e & 31) * 3, x = F[j], y = F[j + 1], v = vert(code >> 5, x, y, F[j + 2]); I[i] = x; I[i + 1] = y; I[i + 2] = v; push(v, y, x); push(x, v, y); } }
    const Q = new Uint16Array(c.nv * 2); for (let i = 0; i < Q.length; i++) Q[i] = Math.min(65535, W[i] * 65535 / 16384 + .5); return { P, Q, I }; }); }
const again = async (u, o) => { for (let i = 0; ; i++) try { const r = await fetch(u, o); if (!r.ok) throw Error(r.status + " " + u); return r; } catch (e) { if (i > 1) throw e; await new Promise(k => setTimeout(k, 250 + i * 500)); } };
onmessage = async e => { try {
  const { url, chunks, enc, len } = e.data; let buf = e.data.buf || await (await again(url)).arrayBuffer(); const h = new Uint8Array(buf, 0, 2);
  if (h[0] === 31 && h[1] === 139) buf = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  const D = enc === 2 ? packed(buf, chunks, len) : enc === 1 ? columns(buf, chunks) : plain(buf, chunks); chunks.forEach((c, i) => { c.d = D[i]; });
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const { P } of D) for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { const v = P[i + k]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; }
  /* 墊底的粗地面：每 4 單位一格，取那一格最低的點再低一點；沒有點的格子用旁邊的補（自由探索時，破洞後面看到的是地，不是天） */
  const G = 65, low = new Float32Array(G * G).fill(99); for (const { P } of D) for (let i = 0; i < P.length; i += 3) { const x = Math.round(P[i] / 1024 + 32), z = Math.round(P[i + 2] / 1024 + 32); if (x >= 0 && z >= 0 && x < G && z < G) { const j = z * G + x, y = P[i + 1] / 256 - .4; if (y < low[j]) low[j] = y; } }
  for (let n = 0, more = true; n < 70 && more; n++) { more = false; const was = low.slice(); for (let j = 0; j < G * G; j++) if (was[j] > 98) { let s = 0, k = 0; const x = j % G; for (const d of [x ? -1 : 0, x < G - 1 ? 1 : 0, -G, G]) { const v = was[j + d]; if (d && v < 98) { s += v; k++; } } if (k) low[j] = s / k; else more = true; } }
  /* 全部放到同一種整數刻度：塊和塊的邊剛好接上，不會有細縫 */
  let sh = 0; while (Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) >> sh > 65600) sh++; const by = new Map(), L0 = lo[0] | 0, L1 = lo[1] | 0, L2 = lo[2] | 0, cut = v => v > 65535 ? 65535 : v; for (const c of chunks) { if (!by.has(c.page)) by.set(c.page, []); by.get(c.page).push(c); }
  const pages = [], move = [];
  for (const [page, list] of [...by].sort((a, b) => a[0] - b[0])) {
    /* 塊的順序照 world.json：同時看得到的排在一起，就能併成一次畫（bake/pipe/cluster.py） */
    const nv = list.reduce((s, c) => s + c.nv, 0), ni = list.reduce((s, c) => s + c.ni, 0), vert = new Uint16Array(nv * 6), index = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), N = new Float32Array(nv * 3), out = []; let v0 = 0, i0 = 0;
    for (const c of list) { const { P, Q, I } = c.d;
      for (let i = 0, b = v0 * 6; i < c.nv; i++, b += 6) { vert[b] = cut(P[i * 3] - L0 >> sh); vert[b + 1] = cut(P[i * 3 + 1] - L1 >> sh); vert[b + 2] = cut(P[i * 3 + 2] - L2 >> sh); vert[b + 4] = Q[i * 2]; vert[b + 5] = Q[i * 2 + 1]; }
      for (let i = 0; i < c.ni; i += 3) { const A = v0 + I[i], B = v0 + I[i + 1], C = v0 + I[i + 2]; index[i0 + i] = A; index[i0 + i + 1] = B; index[i0 + i + 2] = C;
        const a = A * 6, b = B * 6, d = C * 6, x = vert[b] - vert[a], y = vert[b + 1] - vert[a + 1], z = vert[b + 2] - vert[a + 2], X = vert[d] - vert[a], Y = vert[d + 1] - vert[a + 1], Z = vert[d + 2] - vert[a + 2], nx = y * Z - z * Y, ny = z * X - x * Z, nz = x * Y - y * X;
        N[A * 3] += nx; N[A * 3 + 1] += ny; N[A * 3 + 2] += nz; N[B * 3] += nx; N[B * 3 + 1] += ny; N[B * 3 + 2] += nz; N[C * 3] += nx; N[C * 3 + 1] += ny; N[C * 3 + 2] += nz; }
      out.push({ start: i0, count: c.ni, box: c.box, p: c.p || [], m: c.m || c.p || [], q: c.q || c.p || [], n: c.n || c.m || c.p || [] }); v0 += c.nv; i0 += c.ni; }
    /* 法線壓成兩個 8 位元（八面體），只給近處的細節用 */
    for (let i = 0; i < nv; i++) { let x = N[i * 3], y = N[i * 3 + 1], z = N[i * 3 + 2]; const s = 1 / (Math.abs(x) + Math.abs(y) + Math.abs(z) + 1e-9); x *= s; y *= s; z *= s; let u = x, w = z; if (y < 0) { u = (1 - Math.abs(z)) * (x < 0 ? -1 : 1); w = (1 - Math.abs(x)) * (z < 0 ? -1 : 1); } vert[i * 6 + 3] = (u * 127.5 + 128 | 0) << 8 | (w * 127.5 + 128 | 0); }
    pages.push({ page, vert, index, chunks: out }); move.push(vert.buffer, index.buffer);
  }
  const org = lo.map(v => v / 256), step = (1 << sh) / 256; for (const q of pages) tidy(q, { org, step }); postMessage({ org, step, pages, low }, move);
} catch (x) { postMessage({ error: String(x && x.stack || x) }); } close(); };
