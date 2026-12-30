/* 圖片工人（在背景執行，不佔用畫面）：下載 → 解開 → 在顯示卡上做好每一級縮圖並壓成顯示卡能直接讀的格式 → 交回主頁上傳（2026-12-26）
   收：{id,url,fmt,pri,cap,two}；回：{id,fmt,w,h,levels:[{w,h,data}]}，或 {id,fmt:"rgba",bmp}（不能壓縮時交回原圖），失敗回 {id,error}
   two：太陽那張圖。灰色、兩倍寬，左半（晨光）放進紅、右半（白天）放進綠；一倍寬的舊圖就兩邊各放一半，看起來和以前一樣
   fmt：bc1（每點半位元組）、bc7（每點一位元組，畫質較好）、bc5（紅、綠各自獨立，不會互相干擾）、astc（手機，每點一位元組）、rgba（不壓） */
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; uniform sampler2D T; uniform ivec4 A; `;
/* 縮圖：先平方（接近真的亮度）再平均；四乘四的權重帶一點點銳利，遠處才不糊 */
const MIP = HEAD + `out vec4 o; const float W[4]=float[4](-.05,.55,.55,-.05);
void main(){ ivec2 q=(ivec2(gl_FragCoord.xy)+A.xy)*2-1, m=textureSize(T,0)-1; vec3 s=vec3(0.); for(int j=0;j<4;j++) for(int i=0;i<4;i++){ vec3 c=texelFetch(T,clamp(q+ivec2(i,j),ivec2(0),m),0).rgb; s+=c*c*W[i]*W[j]; } o=vec4(sqrt(max(s,0.)),1.); }`;
/* 讀一格 4×4，找出顏色變化最大的方向 */
const LOAD = `out uvec4 o; vec3 c[16];
void load(ivec2 b){ ivec2 m=textureSize(T,0)-1; for(int i=0;i<16;i++) c[i]=texelFetch(T,min(b*4+ivec2(i&3,i>>2),m),0).rgb; }
void axis(out vec3 a, out vec3 b){ vec3 m=vec3(0.); for(int i=0;i<16;i++) m+=c[i]; m/=16.; vec3 xx=vec3(0.), xy=vec3(0.); for(int i=0;i<16;i++){ vec3 d=c[i]-m; xx+=d*d; xy+=d*d.yzx; }
  vec3 v=xx.x>=xx.y&&xx.x>=xx.z?vec3(xx.x,xy.x,xy.z):xx.y>=xx.z?vec3(xy.x,xx.y,xy.y):vec3(xy.z,xy.y,xx.z); float l=dot(v,v); v=l>1e-14?v/sqrt(l):vec3(.577);
  for(int k=0;k<5;k++){ vec3 w=vec3(dot(vec3(xx.x,xy.x,xy.z),v),dot(vec3(xy.x,xx.y,xy.y),v),dot(vec3(xy.z,xy.y,xx.z),v)); float n=dot(w,w); if(n<1e-16) break; v=w/sqrt(n); }
  float lo=1e9, hi=-1e9; for(int i=0;i<16;i++){ float t=dot(c[i]-m,v); lo=min(lo,t); hi=max(hi,t); } a=m+v*hi; b=m+v*lo; }
/* 已知每一點落在線上哪裡，用最小平方反推更準的兩個端點 */
bool refit(float w[16], inout vec3 a, inout vec3 b){ float aa=0.,bb=0.,ab=0.; vec3 ax=vec3(0.),bx=vec3(0.); for(int i=0;i<16;i++){ float s=1.-w[i], t=w[i]; aa+=s*s; bb+=t*t; ab+=s*t; ax+=s*c[i]; bx+=t*c[i]; } float d=aa*bb-ab*ab; if(abs(d)<1e-4) return false; a=clamp((ax*bb-bx*ab)/d,0.,1.); b=clamp((bx*aa-ax*ab)/d,0.,1.); return true; }
`;
const BC1 = HEAD + LOAD + `const vec3 Q=vec3(31.,63.,31.); float w[16]; const float Y[4]=float[4](0.,1./3.,2./3.,1.); const uint K[4]=uint[4](0u,2u,3u,1u);
/* 分數＝每一點的誤差＋整格平均色的偏差（平均偏了，平滑的草地就會出現色塊） */
float score(vec3 a, vec3 b, out uint ix){ vec3 d=b-a, e=vec3(0.); float l=max(dot(d,d),1e-9), s=0.; ix=0u; for(int i=0;i<16;i++){ float t=floor(clamp(dot(c[i]-a,d)/l,0.,1.)*3.+.5); vec3 r=a+d*t/3.-c[i]; s+=dot(r,r); e+=r; w[i]=t/3.; ix|=K[int(t)]<<uint(i*2); } return s+dot(e,e)*.35; }
uvec2 block(ivec2 g){ load(g); vec3 a,b; axis(a,b); vec3 in0=(a-b)/24.; uint ix, bx=0u; float best=1e9; vec3 A0=a,B0=b, qa=round(clamp(a-in0,0.,1.)*Q)/Q, qb=round(clamp(b+in0,0.,1.)*Q)/Q;
  for(int k=0;k<4;k++){ float s=score(qa,qb,ix); if(s<best){ best=s; A0=qa; B0=qb; bx=ix; } if(k==3) break; vec3 x=a,y=b; if(k<2&&refit(w,x,y)){ qa=round(x*Q)/Q; qb=round(y*Q)/Q; } else { /* 顏色幾乎一樣的格子：兩端各往外取一級，中間色才接得上 */ vec3 r=abs(a-b)*Q, big=step(1.5,r), u=max(a,b)*Q, l=min(a,b)*Q, H=mix(floor(u)+1.,round(u),big), L=mix(floor(l),round(l),big), up=step(b,a); qa=clamp(mix(L,H,up)/Q,0.,1.); qb=clamp(mix(H,L,up)/Q,0.,1.); } }
  uvec3 u=uvec3(round(A0*Q)), v=uvec3(round(B0*Q)); uint p=(u.x<<11)|(u.y<<5)|u.z, q=(v.x<<11)|(v.y<<5)|v.z; if(p==q) return uvec2(p|(q<<16),0u); if(p<q){ uint t=p; p=q; q=t; bx^=0x55555555u; } return uvec2(p|(q<<16),bx); }
void main(){ ivec2 g=ivec2(gl_FragCoord.xy)+A.xy; o=uvec4(block(ivec2(g.x*2,g.y)),block(ivec2(g.x*2+1,g.y))); }`;
const BC5 = HEAD + `out uvec4 o; uvec2 block(ivec2 b, int ch){ float v[16], lo=1., hi=0.; ivec2 m=textureSize(T,0)-1; for(int i=0;i<16;i++){ v[i]=texelFetch(T,min(b*4+ivec2(i&3,i>>2),m),0)[ch]; lo=min(lo,v[i]); hi=max(hi,v[i]); }
  uint a=uint(round(hi*255.)), z=uint(round(lo*255.)); if(a==z) return uvec2(a|(z<<8),0u); float A1=float(a)/255., D=float(z)/255.-A1; uvec2 r=uvec2(a|(z<<8),0u);
  for(int i=0;i<16;i++){ uint t=uint(round(clamp((v[i]-A1)/D,0.,1.)*7.)); t=t==0u?0u:t==7u?1u:t+1u; int s=16+i*3; if(s<32){ r.x|=t<<uint(s); if(s>29) r.y|=t>>uint(32-s); } else r.y|=t<<uint(s-32); } return r; }
void main(){ ivec2 g=ivec2(gl_FragCoord.xy)+A.xy; o=uvec4(block(g,0),block(g,1)); }`;
/* 把左右兩半（A.x＝半張多寬）放進紅、綠 */
const TWO = HEAD + `out vec4 o; void main(){ ivec2 q=ivec2(gl_FragCoord.xy); float l=texelFetch(T,q,0).g; o=A.x>0?vec4(l,texelFetch(T,q+ivec2(A.x,0),0).g,0.,1.):vec4(l*.5,l*.5,0.,1.); }`;
/* BC7 第 6 種：兩端各 7 位元＋1 個共用位元，中間 16 級 */
const BC7 = HEAD + LOAD + `float w[16]; int ii[16]; const float V[16]=float[16](0.,4.,9.,13.,17.,21.,26.,30.,34.,38.,43.,47.,51.,55.,60.,64.);
void snap(vec3 e, out uvec3 q, out uint p, out vec3 r){ vec3 f=e*255.; vec3 q0=clamp(round(f*.5),0.,127.), q1=clamp(round((f-1.)*.5),0.,127.); vec3 d0=q0*2.-f, d1=q1*2.+1.-f; if(dot(d0,d0)<=dot(d1,d1)){ q=uvec3(q0); p=0u; r=q0*2./255.; } else { q=uvec3(q1); p=1u; r=(q1*2.+1.)/255.; } }
float score(vec3 a, vec3 b){ vec3 d=b-a; float l=max(dot(d,d),1e-9), s=0.; for(int i=0;i<16;i++){ float t=clamp(dot(c[i]-a,d)/l,0.,1.); int k=int(t*15.+.5); if(k>0&&abs(V[k-1]/64.-t)<abs(V[k]/64.-t)) k--; else if(k<15&&abs(V[k+1]/64.-t)<abs(V[k]/64.-t)) k++; vec3 r=a+d*V[k]/64.-c[i]; s+=dot(r,r); w[i]=V[k]/64.; ii[i]=k; } return s; }
void put(inout uvec4 r, int at, uint v, int n){ int k=at>>5, s=at&31; r[k]|=v<<uint(s); if(s+n>32) r[k+1]|=v>>uint(32-s); }
void main(){ load(ivec2(gl_FragCoord.xy)+A.xy); vec3 a,b,ra,rb; axis(a,b); uvec3 qa,qb,Qa=uvec3(0),Qb=uvec3(0); uint pa,pb,Pa=0u,Pb=0u; int J[16]; float best=1e9;
  for(int k=0;k<3;k++){ snap(clamp(a,0.,1.),qa,pa,ra); snap(clamp(b,0.,1.),qb,pb,rb); float s=score(ra,rb); if(s<best){ best=s; Qa=qa; Qb=qb; Pa=pa; Pb=pb; J=ii; } if(k<2&&!refit(w,a,b)) break; }
  if(J[0]>7){ uvec3 t=Qa; Qa=Qb; Qb=t; uint p=Pa; Pa=Pb; Pb=p; for(int i=0;i<16;i++) J[i]=15-J[i]; }
  uvec4 r=uvec4(64u,0u,0u,0u); for(int i=0;i<3;i++){ put(r,7+i*14,Qa[i],7); put(r,14+i*14,Qb[i],7); } put(r,49,127u,7); put(r,56,127u,7); put(r,63,Pa,1); put(r,64,Pb,1); put(r,65,uint(J[0]),3); for(int i=1;i<16;i++) put(r,64+i*4,uint(J[i]),4); o=r; }`;
/* ASTC 4×4：兩端各 8 位元、中間 8 級，全部是整數位元，手機都認得 */
const ASTC = HEAD + LOAD + `float w[16]; int ii[16];
float score(vec3 a, vec3 b){ vec3 d=b-a; float l=max(dot(d,d),1e-9), s=0.; for(int i=0;i<16;i++){ int k=int(clamp(dot(c[i]-a,d)/l,0.,1.)*7.+.5); w[i]=float(k)/7.; vec3 r=a+d*w[i]-c[i]; s+=dot(r,r); ii[i]=k; } return s; }
void put(inout uvec4 r, int at, uint v, int n){ int k=at>>5, s=at&31; r[k]|=v<<uint(s); if(s+n>32) r[k+1]|=v>>uint(32-s); }
void main(){ load(ivec2(gl_FragCoord.xy)+A.xy); vec3 a,b; axis(a,b); uvec3 Qa=uvec3(0),Qb=uvec3(0); int J[16]; float best=1e9;
  for(int k=0;k<3;k++){ vec3 x=round(clamp(a,0.,1.)*255.), y=round(clamp(b,0.,1.)*255.); float s=score(x/255.,y/255.); if(s<best){ best=s; Qa=uvec3(x); Qb=uvec3(y); J=ii; } if(k<2&&!refit(w,a,b)) break; }
  if(Qb.x+Qb.y+Qb.z<Qa.x+Qa.y+Qa.z){ uvec3 t=Qa; Qa=Qb; Qb=t; for(int i=0;i<16;i++) J[i]=7-J[i]; }   /* 第二端要比較亮，不然會被當成另一種編法 */
  uvec4 r=uvec4(0u); put(r,0,83u,11); put(r,13,8u,4); for(int i=0;i<3;i++){ put(r,17+i*16,Qa[i],8); put(r,25+i*16,Qb[i],8); }
  for(int i=0;i<16;i++) for(int k=0;k<3;k++) if(((J[i]>>k)&1)==1){ int at=127-(i*3+k); r[at>>5]|=1u<<uint(at&31); } o=r; }`;
let gl = null, fbo, vao, dead = false; const P = {}, sleep = ms => new Promise(r => setTimeout(r, ms)); let pace = 0, line = Promise.resolve();
function open() { if (gl || dead) return gl; try { const cv = new OffscreenCanvas(1, 1); gl = cv.getContext("webgl2", { antialias: false, depth: false, stencil: false, alpha: false, powerPreference: "high-performance" }); } catch (e) { gl = null; } if (!gl) { dead = true; return null; } fbo = gl.createFramebuffer(); vao = gl.createVertexArray(); gl.bindVertexArray(vao); return gl; }
/* 編著色器：讓瀏覽器在別的執行緒編，編好才用，畫面不會停 */
const made = {}, build = k => made[k] ||= build1(k).catch(e => { made[k] = null; throw e; });
async function build1(k) { const src = SRC[k], p = gl.createProgram(), hs = [[gl.VERTEX_SHADER, "#version 300 es\nvoid main(){ vec2 q=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(q*2.-1.,0.,1.); }"], [gl.FRAGMENT_SHADER, src]].map(([t, x]) => { const h = gl.createShader(t); gl.shaderSource(h, x); gl.compileShader(h); gl.attachShader(p, h); return h; });
  gl.linkProgram(p); const x = gl.getExtension("KHR_parallel_shader_compile"); if (x) while (!gl.getProgramParameter(p, x.COMPLETION_STATUS_KHR)) await sleep(8); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(k + " " + hs.map(h => gl.getShaderInfoLog(h)).join(" ")); p.A = gl.getUniformLocation(p, "A"); P[k] = p; }
const target = t => { gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); };
const tex = (f, w, h, n) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, n, f, w, h); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
/* 等顯示卡做完再讀，不讓它停下來等。一張圖的每一級放在同一塊緩衝區，只等一次：顯示卡忙的時候每等一次就要排隊一次，
   以前十六張圖要等一百八十次，會拖到半分鐘（2026-12-26） */
async function take(buf, list) { const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); do await sleep(1); while (gl.clientWaitSync(s, 0, 0) === gl.TIMEOUT_EXPIRED); gl.deleteSync(s); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buf); for (const q of list) gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, q.off, q.data, q.at, q.bytes); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); }
const SRC = { mip: MIP, two: TWO, bc1: BC1, bc7: BC7, bc5: BC5, astc: ASTC }, HALF = { bc1: 1 };
async function encode(bmp, fmt, two, sent) {
  await build("mip"); await build(fmt); if (two) await build("two");
  const all = bmp.width, h = bmp.height, half2 = two && all > h, w = half2 ? all >> 1 : all, n = Math.log2(Math.max(w, h)) + 1 | 0, mip = [], src = mip[0] = tex(gl.RGBA8, all, h, 1), ROW = Math.max(64, Math.min(h, (1 << 20) / all | 0));
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  for (let y = 0; y < h; y += ROW) { gl.bindTexture(gl.TEXTURE_2D, src); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, y); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, all, Math.min(ROW, h - y), gl.RGBA, gl.UNSIGNED_BYTE, bmp); gl.flush(); if (pace) await sleep(pace); }
  gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0); bmp.close && bmp.close();
  if (two) { mip[0] = tex(gl.RGBA8, w, h, 1); target(mip[0]); gl.useProgram(P.two); gl.uniform4i(P.two.A, half2 ? w : 0, 0, 0, 0); gl.bindTexture(gl.TEXTURE_2D, src); gl.viewport(0, 0, w, h); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.deleteTexture(src); if (pace) { gl.flush(); await sleep(pace); } }
  /* 每一級縮圖各用一張（同一張圖邊讀邊寫，有些顯示卡會出錯） */
  gl.useProgram(P.mip); for (let l = 1; l < n; l++) { const a = Math.max(1, w >> l), b = Math.max(1, h >> l); mip[l] = tex(gl.RGBA8, a, b, 1); target(mip[l]); gl.bindTexture(gl.TEXTURE_2D, mip[l - 1]); gl.viewport(0, 0, a, b); gl.drawArrays(gl.TRIANGLES, 0, 3); if (pace && l === 1) { gl.flush(); await sleep(pace); } }
  const half = HALF[fmt], bw = half ? 8 : 16, tw = Math.max(1, half ? w >> 3 : w >> 2), th = Math.min(256, Math.max(1, h >> 2)), dst = tex(gl.RGBA32UI, tw, th, 1), levels = [], parts = [], pr = P[fmt], buf = gl.createBuffer(); let size = 0, list = [];
  for (let l = 0; l < n; l++) { const lw = Math.max(1, w >> l), lh = Math.max(1, h >> l), nx = Math.max(1, lw + 3 >> 2), ny = Math.max(1, lh + 3 >> 2), px = half ? nx + 1 >> 1 : nx, data = new Uint8Array(nx * ny * bw); levels.push({ w: lw, h: lh, data });
    for (let y = 0; y < ny; y += th) { const r = Math.min(th, ny - y); parts.push({ l, y, px, r, data, at: y * nx * bw, bytes: r * nx * bw, off: size }); size += px * r * 16; } }
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buf); gl.bufferData(gl.PIXEL_PACK_BUFFER, size, gl.STREAM_READ); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
  for (const q of parts) { gl.useProgram(pr); gl.bindTexture(gl.TEXTURE_2D, mip[q.l]); target(dst); gl.viewport(0, 0, q.px, q.r); gl.uniform4i(pr.A, 0, q.y, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buf); gl.readPixels(0, 0, q.px, q.r, gl.RGBA_INTEGER, gl.UNSIGNED_INT, q.off); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); list.push(q);
    if (q.px * q.r > 3e4) { gl.flush(); if (pace) { await take(buf, list); list = []; await sleep(pace); } } }   /* 開場以後在背景做的大張：做一塊、等一塊、歇一下，不搶畫面 */
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); for (const t of [...mip, dst]) gl.deleteTexture(t); sent && sent(); if (list.length) await take(buf, list); gl.deleteBuffer(buf); return { w, h, levels };
}
/* 著色器先編好（編的時候顯示卡會停一下，所以要在開場時做完） */
/* 2026-12-29 四支一起交出去編(以前編完一支才交下一支,第一張地面要多等半秒);list＝"auto":<head> 就先叫起來的時候還不知道要哪一種,自己看顯示卡猜,猜錯只是多編一支 */
const guess = lite => { const has = n => gl.getExtension(n), i = has("WEBGL_debug_renderer_info"), weak = lite || /Intel|UHD|Iris|Basic|SwiftShader|Mali|Adreno/i.test(i ? gl.getParameter(i.UNMASKED_RENDERER_WEBGL) : ""), a = has("WEBGL_compressed_texture_astc"), s3 = has("WEBGL_compressed_texture_s3tc"), c = !weak && has("EXT_texture_compression_bptc") ? "bc7" : s3 ? "bc1" : a ? "astc" : null; return c ? [[c], [has("EXT_texture_compression_rgtc") ? "bc5" : c, true]] : []; };
function warm(list, lite) { const before = line; line = (async () => { await before; try { if (open()) list = list === "auto" ? guess(lite) : list; if (gl) { for (const k of new Set(["mip", "two", ...list.map(l => l[0])])) if (SRC[k]) build(k).catch(() => { }); } if (gl) for (const [f, two] of list) if (SRC[f]) await encode(await createImageBitmap(new ImageData(8, 8)), f, two); } catch (e) { console.warn("compress", e.message); } })(); }
/* 不能壓縮的機器：在這裡把左右兩半放進紅、綠。連畫布都沒有的舊瀏覽器，交給主頁做（side） */
const halves = bmp => { const w = bmp.width, h = bmp.height, W = w > h ? w >> 1 : w, c = new OffscreenCanvas(w, h).getContext("2d"); c.drawImage(bmp, 0, 0); bmp.close(); const a = c.getImageData(0, 0, w, h).data, o = new ImageData(W, h), d = o.data; for (let y = 0, k = 0; y < h; y++) for (let x = 0; x < W; x++, k += 4) { const i = (y * w + x) * 4; d[k] = W < w ? a[i] : a[i] >> 1; d[k + 1] = W < w ? a[i + W * 4] : a[i] >> 1; d[k + 3] = 255; } return createImageBitmap(o); };
/* 下載和解圖可以一次做好幾張；壓縮一次一張，照順序 */
/* 網路偶爾會斷：同一個檔案最多再試兩次 */
const again = async (u, o) => { for (let i = 0; ; i++) try { const r = await fetch(u, o); if (!r.ok) throw Error(r.status + " " + u); return r; } catch (e) { if (i > 1) throw e; await new Promise(k => setTimeout(k, 250 + i * 500)); } };
async function job(m) { try { const blob = m.bmp ? m : await (await again(m.url, { priority: m.pri || "auto" })).blob(); let turn; const before = line; line = new Promise(k => turn = k);
  try { let bmp = m.bmp || createImageBitmap(blob, { premultiplyAlpha: "none", colorSpaceConversion: "none", ...(m.cap ? { resizeWidth: m.cap, resizeHeight: m.cap, resizeQuality: "high" } : {}) }); await before; bmp = await bmp; if (m.fmt === "rgba" || !open()) { const side = m.two && typeof OffscreenCanvas === "undefined"; if (m.two && !side) bmp = await halves(bmp); if (bmp.width > 2048) bmp = await createImageBitmap(bmp, { resizeWidth: 2048, resizeHeight: 2048 }); return postMessage({ id: m.id, fmt: "rgba", w: bmp.width, h: bmp.height, bmp, side, bytes: blob.size }, [bmp]); }
    const e = await encode(bmp, m.fmt, m.two, turn); postMessage({ id: m.id, fmt: m.fmt, bytes: blob.size, ...e }, e.levels.map(l => l.data.buffer)); } finally { turn(); } } catch (e) { postMessage({ id: m.id, error: String(e && e.message || e) }); } }
onmessage = e => { const m = e.data; if ("pace" in m) { pace = m.pace; return; } if (m.end) { gl && gl.getExtension("WEBGL_lose_context")?.loseContext(); return close(); } if (m.warm) { warm(m.warm, m.lite); return; } job(m); };
