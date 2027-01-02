/* 2027-01-02 無縫換頁：換頁過來時依序進場（海 → 標題 → 水滴 → 小水滴 → 導覽和刻度）；直接打開、重新整理照舊有圓環 */
/* 投資項目：走路、玻璃球、打開的大圖、選單和鍵盤（2026-12-29）
   從 play-invest-2-backup-1229.html 裡那一份接過來，操作和文字都一樣。換掉的是：
   海 → reef.js（一條真的海底峽谷，一路往前游），最後一站 → gather.js（四顆球匯聚成 LOGO），
   少一道縮小圖的步驟，前景的解析度提高，沒人動的時候慢慢停下來省電。變數名稱是舊檔壓縮過的，沒有原始檔可以還原。 */
(() => {
  "use strict";
  const I = window,
    O = document,
    F = O.documentElement,
    Nn = O.body,
    Z = (t) => O.querySelector(t),
    Pn = (t) => [...O.querySelectorAll(t)],
    Mt = (t, e, n = "") => {
      const r = O.createElement(t);
      return (e && (r.className = e), (r.innerHTML = n), r);
    },
    H = F.dataset.go,
    le = /[?&]type=l\b/.test(location.search) && !F.classList.add("type-l"),
    E = Z("#stage"),
    In = Z("#route-length"),
    ce = Pn(".st"),
    A = ce.length,
    Y = matchMedia("(prefers-reduced-motion: reduce)"),
    ke = matchMedia("(hover: none)").matches,
    Bn = /[?&]poster\b/.test(location.search),
    p = {
      calm: 170,
      dwell: 350, // 2026-12-30 每顆水滴稍微卡一下，內容才不會一下就跑掉：到站以後至少停幾毫秒才放行（0 ＝ 不卡，跟以前一樣）
      near: 0.06, // 離站多近算到站（一站 ＝ 1）
      open: 1.9,
      close: 1.65,
      settle: 2.7,
      wordsIn: 1.18,
      mag: -0.085,
      stream: 14,
      ring: 20,
      follow: 4.8, // 跟得多緊（越大越硬）
      top: 0.92, // 每秒最多走幾站
      push: 3.4, // 起步多快
      last: 3.8, // 最後一段（匯聚成 LOGO）是平常一段的幾倍久
      leg: 1.8, // 最後一段要捲多長（平常一段 ＝ 1）；改了要連 HTML 的 #route-length 一起改
      back: 1.7, // 倒回去快幾倍
      R: 2.2,
      ball: 0.57,
      side: 0.15,
      far: 7,
      eyeY: 1.6,
      hang: 0.36,
      ballM: 0.66,
      sideM: 0.055,
      yM: 0.335,
      clear: 1.15,
      one: 0.088, // 開場那一顆的半徑：電腦是畫面高的幾成
      oneM: 0.18, // 手機是畫面寬的幾成
      fill: [0.12, 0.7], // 走到第幾站的時候，那一顆從清水變成有畫面
      show: [0.24, 0.66], // 後面的球在這一段浮出來
      dew: [0.03, 0.34], // 小水滴在這一段浮出來
      mouse: 0.021,
      rest: 0.036,
      idle: 4e3,
      rest0: 4e4,
    },
    x = (t, e = 0, n = 1) => (t < e ? e : t > n ? n : t),
    G = (t, e, n) => t + (e - t) * n,
    w = (t, e, n) => ((n = x((n - t) / (e - t))), n * n * (3 - 2 * n)),
    Ot = (t) => new Promise((e) => setTimeout(e, t)),
    vt = () => new Promise((t) => requestAnimationFrame(t)),
    fe = (t, e, n, r) => (a) => {
      if (a <= 0) return 0;
      if (a >= 1) return 1;
      let i = a;
      for (let l = 0; l < 7; l++) {
        const c = 1 - i,
          m = 3 * c * c * i * t + 3 * c * i * i * n + i * i * i - a,
          d = 3 * c * c * t + 6 * c * i * (n - t) + 3 * i * i * (1 - n);
        i = x(i - m / Math.max(d, 0.001));
      }
      const o = 1 - i;
      return 3 * o * o * i * e + 3 * o * i * i * r + i * i * i;
    },
    Dn = fe(0.55, 0, 0.45, 1),
    Fn = fe(0.42, 0, 0.14, 1),
    Un = fe(0.25, 0.1, 0.2, 1),
    Ue = (t) => w(0.1, 0.42, t) * (1 - Un(x((t - 0.36) / 0.64))),
    Ce = (t, e) => (t || "").split("/")[e].trim().split(" ").map(Number),
    b = ce.map((t, e) => ({
      e: t,
      i: e,
      id: t.id,
      pic: t.dataset.pic,
      way: t.querySelector(".way"),
      full: t.querySelector(".full"),
      r: t.dataset.side === "l" ? -1 : 1,
      lit: [+(t.dataset.lit || 1), +(t.dataset.lift || 0.3)],
      wide: +(t.dataset.wide || 1),
      t: null,
      s: null,
      m: null,
      f: 0,
      job: null,
      used: 0,
      c: [0, 0, -99],
      R: 0,
      x: 0,
      y: 0,
      seen: !1,
      hv: 0,
      tx: 0,
      ty: 0,
      last: "",
      w: [0, 0, 0, 0],
      q: [0, 0, 0, 0],
    })),
    g = b.filter((t) => t.pic),
    Oe = g.length > 5,
    Cn = { profile: "insight", philosophy: "research", top: "top" },
    Et = (t) => (
      (t = decodeURIComponent(t.replace(/^#/, ""))),
      Math.max(
        0,
        b.findIndex((e) => e.id === (Cn[t] || t)),
      )
    );
  for (const t of g) {
    const e = t.e.querySelector("h2").cloneNode(!0),
      n = Mt("div");
    ((n.className = "t"),
      n.append(...e.childNodes),
      t.full.prepend(n),
      t.full.setAttribute("role", "dialog"),
      t.full.setAttribute("aria-label", t.e.getAttribute("aria-label")),
      (t.full.inert = !0),
      [...t.full.querySelectorAll(".l")].forEach((r, a) => r.style.setProperty("--i", a)));
  }
  for (const t of b) ((t.L = [...t.way.querySelectorAll(".l")].map((e, n) => (e.style.setProperty("--i", n), e.firstElementChild))), (t.go = t.way.querySelector(".go")));
  const ui = I.GO_UI,
    ue = (t, e, n, r = "") =>
      `<button type="button" class="ico ${r}" id="${t}" aria-label="${e}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="${n}"/></svg></button>`;
  const it = Mt(
    "nav",
    "foot" + (Oe ? " many" : ""),
    g
      .map(
        (t) =>
          `<a class="seat" href="#${t.id}"><i><svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="28.6" pathLength="100"/></svg></i><span>${t.e.dataset.name}</span></a>`,
      )
      .join("") +
      `<div class="pager">${ue("prev", "上一個", "M9.8 3.8 5.6 8l4.2 4.2", "arrow")}${ue("next", "下一個", "M6.2 3.8 10.4 8l-4.2 4.2", "arrow")}</div>`,
  );
  (it.setAttribute("aria-label", "其他"), (it.inert = !0), Z("main").after(it));
  const de = [...it.querySelectorAll(".seat")],
    Gt = Mt("p", "say-it");
  (Gt.setAttribute("aria-live", "polite"), Nn.append(Gt));
  let s,
    y,
    k = {},
    ut,
    $ = !1,
    Rt,
    Q = !1,
    Ge = !1;
  const S = 3553,
    qn = `#version 300 es
out vec2 v;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);v=p*.5+.5;gl_Position=vec4(p,0.,1.);}`,
    zn = `#version 300 es
uniform vec4 bx;out vec2 v;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1);v=mix(bx.xy,bx.zw,p);gl_Position=vec4(v*2.-1.,0.,1.);}`,
    pe = {};
  Z("#fs")
    .textContent.split(/\/\/@@ /)
    .slice(1)
    .forEach((t) => {
      const e = t.indexOf(`
`);
      pe[t.slice(0, e).trim().split(" ")[0]] = t.slice(e + 1);
    });
  const qe = { A: 0, B: 1, Bs: 2, mA: 3, mB: 4, Z: 5, Q: 6 },
    At = 7;
  function ze(t, e) {
    const n = s.createShader(s.FRAGMENT_SHADER),
      r = s.createShader(s.VERTEX_SHADER),
      a = s.createProgram(),
      i =
        `#version 300 es
` +
        (H === "sea"
          ? `#define SEA
`
          : "") +
        `precision highp float;
` +
        (e
          ? `uniform sampler2D Z;uniform float T;
` + pe.glass
          : "");
    (s.shaderSource(r, t === "ball" ? zn : qn),
      s.shaderSource(
        n,
        i +
          (t === "lens"
            ? y.glsl +
              `
`
            : "") +
          pe[t].replace("@@env", "").replace(
            "void main(){vec2 P=vec2(v.x,1.-v.y)*S,p2=P",
            (t === "ball"
              ? y.glsl +
                `
`
              : "") + "void main(){vec2 P=vec2(v.x,1.-v.y)*S,p2=P",
          ),
      ));
    for (const l of [r, n]) (s.compileShader(l), s.attachShader(a, l));
    s.linkProgram(a);
    const o = { p: a, f: n, u: null };
    return ((k[t] = o), o);
  }
  async function Ye(t) {
    const e = s.getExtension("KHR_parallel_shader_compile");
    for (; e && !s.isContextLost() && !s.getProgramParameter(t.p, e.COMPLETION_STATUS_KHR);) await Ot(10);
    if (s.isContextLost()) throw "lost";
    if (!s.getProgramParameter(t.p, s.LINK_STATUS)) throw Error(s.getShaderInfoLog(t.f) || s.getProgramInfoLog(t.p));
    const n = {};
    s.useProgram(t.p);
    for (let r = 0, a = s.getProgramParameter(t.p, s.ACTIVE_UNIFORMS); r < a; r++) {
      const i = s.getActiveUniform(t.p, r).name;
      ((n[i] = s.getUniformLocation(t.p, i)), i in qe && s.uniform1i(n[i], qe[i]));
    }
    return ((t.u = n), t);
  }
  const L = (t, e) => {
      (s.activeTexture(s.TEXTURE0 + t), s.bindTexture(S, e));
    },
    me = (t, e = s.CLAMP_TO_EDGE) => {
      (s.texParameteri(S, s.TEXTURE_MIN_FILTER, t),
        s.texParameteri(S, s.TEXTURE_MAG_FILTER, s.LINEAR),
        s.texParameteri(S, s.TEXTURE_WRAP_S, e),
        s.texParameteri(S, s.TEXTURE_WRAP_T, e));
    },
    _t = (t, e) => {
      s.useProgram(t.p);
      for (const n in e) {
        const r = t.u[n],
          a = e[n];
        r && (typeof a == "number" ? s.uniform1f(r, a) : s["uniform" + a.length + "fv"](r, a));
      }
    },
    $e = (t, e, n) => {
      const r = s.createTexture(),
        a = s.createFramebuffer();
      return (
        L(At, r),
        s.texStorage2D(S, n ? Math.floor(Math.log2(Math.max(t, e))) + 1 : 1, s.RGBA8, t, e),
        me(n ? s.LINEAR_MIPMAP_LINEAR : s.LINEAR),
        s.bindFramebuffer(s.FRAMEBUFFER, a),
        s.framebufferTexture2D(s.FRAMEBUFFER, s.COLOR_ATTACHMENT0, S, r, 0),
        { t: r, f: a, w: t, h: e }
      );
    },
    He = { premultiplyAlpha: "none", colorSpaceConversion: "none" },
    qt = "images/units/";
  let q = !1,
    J = 0,
    ge = Promise.resolve(),
    Yn = 0;
  const Xe = (() => {
    let t = null,
      e = 0;
    const n = new Map();
    try {
      if (!I.OffscreenCanvas || !new OffscreenCanvas(1, 1).getContext("2d")) return null;
      t = new Worker(
        URL.createObjectURL(
          new Blob(
            [
              'onmessage=async({data:[n,u]})=>{try{const r=await fetch(u);if(!r.ok)throw r.status+" "+u;const b=await createImageBitmap(await r.blob()),w=b.width,h=b.height,c=new OffscreenCanvas(w,h).getContext("2d",{willReadFrequently:true});c.drawImage(b,0,0);b.close();const d=c.getImageData(0,0,w,h).data.buffer;postMessage([n,w,h,d],[d])}catch(e){postMessage([n,0,0,String(e)])}}',
            ],
            { type: "text/javascript" },
          ),
        ),
      );
    } catch {
      return null;
    }
    return (
      (t.onmessage = ({ data: [r, a, i, o] }) => {
        const [l, c] = n.get(r);
        (n.delete(r),
          a
            ? l({
                width: a,
                height: i,
                px: new Uint8Array(o),
                close() {
                  this.px = null;
                },
              })
            : c(o));
      }),
      (t.onerror = (r) => {
        (r.preventDefault(), I.console.warn("go: pictures are read by the page itself"), (t = null), n.forEach(([, a]) => a("helper")), n.clear());
      }),
      (r) =>
        t
          ? new Promise((a, i) => {
              (n.set(++e, [a, i]), t.postMessage([e, new URL(r, location.href).href]));
            })
          : Promise.reject("helper")
    );
  })();
  async function ye(t) {
    if (Xe)
      try {
        return await Xe(t);
      } catch (n) {
        if (n !== "helper") throw n;
      }
    const e = await fetch(t);
    if (!e.ok) throw e.status + " " + t;
    return createImageBitmap(await e.blob(), He);
  }
  const We = (t) => (t.px ? s.texImage2D(S, 0, s.RGBA8, t.width, t.height, 0, s.RGBA, s.UNSIGNED_BYTE, t.px) : s.texImage2D(S, 0, s.RGBA8, s.RGBA, s.UNSIGNED_BYTE, t)),
    zt = (t, e) => {
      const n = s.createTexture();
      return (L(At, n), me(t, e), s.pixelStorei(s.UNPACK_ALIGNMENT, 4), n);
    };
  function Tt(t) {
    return (t.sj ||= (async () => {
      const e = J,
        n = await ye(qt + "go-2/ball/" + t.pic + (q ? "-m" : "") + ".webp");
      if ((await vt(), e !== J)) return;
      const r = zt(s.LINEAR_MIPMAP_LINEAR, s.MIRRORED_REPEAT);
      (Rt && s.texParameterf(S, Rt.TEXTURE_MAX_ANISOTROPY_EXT, 6), We(n), s.generateMipmap(S), n.close(), (t.s = r), (t.up ??= Q ? 0 : 1), j());
    })().catch((e) => {
      (console.warn("go:", e), (t.sj = null));
    }));
  }
  async function $n(t, e) {
    const n = t.width,
      r = t.height,
      a = s.createTexture();
    (L(At, a),
      s.texStorage2D(S, Math.floor(Math.log2(Math.max(n, r))) + 1, s.RGBA8, n, r),
      me(s.LINEAR_MIPMAP_LINEAR, s.MIRRORED_REPEAT),
      Rt && s.texParameterf(S, Rt.TEXTURE_MAX_ANISOTROPY_EXT, 4),
      s.pixelStorei(s.UNPACK_ALIGNMENT, 4));
    const i = 16;
    for (let o = 0; o < i; o++) {
      const l = Math.round((r * o) / i),
        c = Math.round((r * (o + 1)) / i) - l,
        m = t.px ? null : await createImageBitmap(t, 0, l, n, c, He);
      if ((await vt(), e !== J)) return null;
      (L(At, a), m ? (s.texSubImage2D(S, 0, 0, l, s.RGBA, s.UNSIGNED_BYTE, m), m.close()) : s.texSubImage2D(S, 0, 0, l, n, c, s.RGBA, s.UNSIGNED_BYTE, t.px, l * n * 4));
    }
    return (await vt(), e !== J ? null : (L(At, a), s.generateMipmap(S), a));
  }
  function ht(t) {
    if (!t.pic || !s) return Promise.resolve();
    if (((t.used = ++Yn), t.t)) return Promise.resolve(t);
    if (t.job) return t.job;
    const e = J,
      n = qt + t.pic + (q ? "-m" : "");
    return (t.job = (async () => {
      const [r, a] = await Promise.all([ye(n + ".webp"), ye(n + "-map.webp").catch(() => null)]);
      return (
        await (ge = ge
          .then(async () => {
            if (e !== J || s.isContextLost()) return;
            a && ((t.m = zt(s.LINEAR)), We(a), a.close());
            const i = await $n(r, e);
            ((t.t = i), (t.f = 0), r.close());
          })
          .catch((i) => console.warn("go:", i))),
        e === J && ((t.job = null), Xn(), j()),
        t
      );
    })().catch((r) => {
      (console.warn("go:", r), (t.job = null));
    }));
  }
  const Hn = (t) => t.i === _ || (u && (u.o === t || u.from === t));
  function Xn() {
    const t = g.filter((e) => e.t).sort((e, n) => e.used - n.used);
    for (; t.length > 3;) {
      const e = t.findIndex((r) => !Hn(r));
      if (e < 0) return;
      const n = t.splice(e, 1)[0];
      (s.deleteTexture(n.t), n.m && s.deleteTexture(n.m), (n.t = n.m = null), (n.f = 0));
    }
  }
  let je = 0,
    _ = 0;
  function Yt(t = 1) {
    (clearTimeout(je),
      (je = setTimeout(async () => {
        for (const e of [_, _ + t, _ - t]) b[e]?.pic && (await ht(b[e]), await Ot(40));
      }, 90)));
  }
  let h = 1,
    f = 1,
    tt = 1,
    we = 1,
    ot = [1, 1],
    Lt = null,
    lt = null, ql = 2, gather = null, drops = null, z = 1,
    xe = 0.66,
    T = 1,
    be = [],
    Ve = [0.74, 1, 0.84],
    ha = 0;
  const $t = () => Math.min(innerWidth, innerHeight) < 600;
  function Me() {
    ((h = E.offsetWidth), (f = E.offsetHeight), (tt = Math.max(0.7, Math.min(devicePixelRatio || 1, Bn ? 3 : $t() ? 2.5 : 2, Math.sqrt((Bn ? 9e6 : $t() ? 22e5 : 46e5) / (h * f))) * we)));
    const t = Math.round(h * tt),
      e = Math.round(f * tt);
    ((E.width !== t || E.height !== e) && ((E.width = t), (E.height = e)), (tt = t / h), (z = (In.offsetHeight - f) / (A - 2 + p.leg)));
    const n = q ? 1170 / 2532 : 16 / 9,
      r = Math.max(h, f * n);
    if (((ot = [r, r / n]), y)) {
      y.size(t, e);
      const i = h / f,
        o = Math.tan(y.fov / 2) * (i > 16 / 9 ? 16 / 9 / i : x(Math.sqrt(1.6 / i), 1, 1.38));
      ((xe = 2 * Math.atan(o)), (T = (i < 0.6 ? (h * 2532) / 1170 : f) / 2 / o), i < 0.6 && (xe = 2 * Math.atan(f / 2 / T)));
      Lt && (s.deleteTexture(Lt.t), s.deleteFramebuffer(Lt.f));
      ((Lt = null), (lt = { t: y.tex }), (ql = Math.log2(y.h / Math.max(1, e >> 2))), Wn());
    }
    const a = getComputedStyle(F).getPropertyValue("--deep").trim().split(/\s+/).map(Number);
    (a.length === 3 && (Ve = a), ve());
  }
  const ve = () => {
      be = de.map((t) => {
        const e = t.querySelector("i").getBoundingClientRect();
        return { x: e.x + e.width / 2, y: e.y + e.height / 2, R: e.width / 2 - 2 };
      });
    },
    Ke = (t) => {
      const e = Math.cos(t.yaw),
        n = Math.sin(t.yaw),
        r = Math.cos(t.pitch),
        a = Math.sin(t.pitch),
        i = Math.cos(t.roll || 0),
        o = Math.sin(t.roll || 0),
        l = [e, 0, -n],
        c = [n * a, r, e * a],
        m = [n * r, -a, e * r];
      return { r: [0, 1, 2].map((d) => l[d] * i + c[d] * o), u: [0, 1, 2].map((d) => c[d] * i - l[d] * o), b: m, p: t.pos };
    },
    Ht = (t, e) => {
      const n = [e[0] - t.p[0], e[1] - t.p[1], e[2] - t.p[2]],
        r = (a) => a[0] * n[0] + a[1] * n[1] + a[2] * n[2];
      return [r(t.r), r(t.u), r(t.b)];
    };
  let Ze = 26,
    W = 11,
    dt = null;
  const Xt = (t) => {
      const e = x(Math.floor(t), 0, A - 2),
        n = t - e;
      return dt[e] + (dt[e + 1] - dt[e]) * n;
    },
    Wt = (t) => {
      const e = y.path(t);
      if (y.water == null) return e;
      const n = e.pos[1] - y.water;
      return { ...e, pos: [e.pos[0], y.water + p.eyeY + x(n - 1.9, -0.06, 0.06), e.pos[2]] };
    },
    Ee = (t) => Ke({ ...t, roll: 0 }),
    Qe = (t, e, n, r) => [0, 1, 2].map((a) => t.p[a] + r * ((t.r[a] * (e - h / 2)) / T + (t.u[a] * (f / 2 - n)) / T - t.b[a])),
    Je = H === "sea" ? 0.36 : 0.8;
  let pt = 1,
    St = 0.15,
    Sr = 0.15,
    Sx = (r) => (r > 0 ? Sr : St),
    Re = 0.5;
  function tn(t, e) {
    const n = b[t],
      i = h / f < 1,
      one = !t && e === 1, // 開場只有這一顆：正中間，近一點、大一點
      r = one ? (p.R * T) / (i ? p.oneM * h : Math.min(p.one * f, 0.09 * h)) : W + Ze * e + p.far * Math.min(e, 2) * (le ? 1.3 : 1),
      a = (p.R * T) / r,
      o = y.water != null;
    let l, c;
    return (
      n.pic
        ? i
          ? ((l = h * (0.5 - n.r * (e === 1 ? 0.365 : 0.19))), (c = f * (e === 1 ? 0.503 : 0.527)))
          : ((l = h * (0.5 + n.r * Sx(n.r)) - n.r * (pt + (e > 1 ? 0.026 : 0.038) * h + a)),
            (c = o ? (e === 1 ? f * 0.42 : Re - 0.012 * f) : f * (e === 1 ? 0.6 : 0.445)),
            e > 2 && (l += n.r * 0.012 * h))
        : (([l, c] = (
            i
              ? o
                ? [
                    [0.6, 0.545],
                    [0.28, 0.535],
                    [0.44, 0.565],
                  ]
                : [
                    [0.6, 0.42],
                    [0.28, 0.47],
                    [0.47, 0.52],
                  ]
              : o
                ? [
                    [0.548, 0.57],
                    [0.432, 0.555],
                    [0.372, 0.59],
                  ]
                : [
                    [0.535, 0.455],
                    [0.425, 0.505],
                    [0.368, 0.445],
                  ]
          )[Math.min(e, 3) - 1]),
          one && ([l, c] = [0.5, i ? 0.46 : 0.5]) /* 2027-01-01 正中央，和 about 同一個位置；手機 .46 ＝ 瀏覽器上下列在的時候看得到的正中央 */,
          (l *= h),
          (c *= f)),
      { x: l, y: c, z: r, q: a }
    );
  }
  function Wn() {
    ui.measure();
    ((dt = y.stops?.length >= A ? y.stops : b.map((e, n) => (n * y.length) / (A - 1))), (Ze = (dt[A - 1] - dt[0]) / (A - 1)));
    const t = h / f < 1;
    ((pt = t ? (p.ballM * h) / 2 : Math.min(p.ball * f, h * (0.24 + 0.08 * w(760, 1000, h) + 0.04 * w(1000, 1400, h))) / 2),
      (W = p.R / Math.sin(Math.atan(pt / T))),
      (St = t ? p.sideM : Math.max(0.14, p.side + (pt / h - 0.1484) * 1.1) + (le ? 0.025 : 0)),
      (Sr = St),
      /* 兩側有刻度尺和圓盤：左邊的球不壓到刻度尺，右邊的球往右讓，字才放得下 */
      !t && ui.left && ((St = Math.max(0.05, Math.min(St, 0.5 - (ui.left + 28 + pt) / h))), (Sr = Math.max(St, Math.min(Sr + 0.05, 0.5 - (h - ui.right + 40 + pt) / h)))),
      (Re = f / 2 + Math.tan(y.path(0).pitch) * T));
    for (const e of g) {
      const n = Xt(e.i),
        r = Ee(Wt(n)),
        a = Qe(r, h * (0.5 + e.r * Sx(e.r)), f * (t ? p.yM : 0.49), W);
      (y.water != null && !t ? (a[1] = y.water + p.R + p.hang) : y.water != null && (a[1] = Math.max(a[1], y.water + p.R + p.hang)), (e.w0 = a), (e.at = n + W));
      const i = Ee(Wt(n + W)),
        o = Ht(i, a);
      ((e.side = [i.r[0], 0, i.r[2]]),
        (e.push = Math.max(0, p.R + p.clear - o[0] * e.r)),
        (e.off = [1, 2, 3].map((c) => {
          const m = Math.max(0, e.i - c),
            d = tn(m, e.i - m),
            v = Qe(Ee(Wt(Xt(m))), d.x, d.y, d.z);
          return (y.water != null && (v[1] = Math.max(v[1], y.water + p.R + 0.15)), v.map((C, D) => C - a[D]));
        })));
      const l = Ht(r, a);
      ((e.py = 0.5 * f - (l[1] / -l[2]) * T), (e.a0 = [Math.atan2(l[0], -l[2]), Math.atan2(l[1], -l[2])]));
    }
    en();
  }
  function en() {
    const t = h / f < 1;
    for (const e of g) {
      const n = e.e.style;
      if (((e.box0 = 0), t)) {
        for (const l of ["--tx", "--ty", "--tw"]) n.removeProperty(l);
        continue;
      }
      const r = b[e.i + 1]?.pic ? tn(e.i, 1) : null,
        a = 0.027 * h,
        i = e.r > 0 ? Math.max(h * (le ? 0.115 : 0.15), ui.left + 36) : r ? r.x + r.q + a : h * (0.5 - St) + pt + h * 0.1,
        o = e.r > 0 ? (r ? r.x - r.q - a * 0.7 : h * (0.5 + Sr) - pt - a * 1.5) : Math.min(h - Math.max(104, h * 0.055), (ui.right || h) - 26);
      (n.setProperty("--tx", i.toFixed(1) + "px"), n.setProperty("--tw", (o - i).toFixed(1) + "px"));
    }
    if (!t) {
      const e = g.map((n) => n.way.offsetHeight);
      g.forEach((n, r) => n.e.style.setProperty("--ty", Math.max(112 + e[r] / 2, y.water != null ? Math.min(n.py, Re - 0.024 * f - e[r] / 2) : n.py).toFixed(1) + "px"));
    }
  }
  const jn = 1.2533,
    Vn = -0.3133,
    nn = (t) => {
      const e = Math.floor(t),
        n = t - e;
      return e + n - (jn * Math.sin(6.28319 * n)) / 6.28319 - (Vn * Math.sin(12.56637 * n)) / 12.56637;
    },
    Nt = (t) => (t > A - 2 ? A - 2 + G(t - A + 2, w(A - 2, A - 1, t), 0.5) : nn(x(t, 0, A - 1))) /* 最後一段貼著手指走，其他段在每一站附近會黏一下 */;
  /* 位置有三把尺：N ＝ 捲到第幾站；va ＝ 走了多久（前面每段長 1，最後一段長 p.last）；M ＝ 鏡頭在第幾站。
     最後一段鏡頭先快後慢，四顆球在它慢下來的時候合成 LOGO。全部只跟 va 走，所以往回捲就是原路倒回去 */
  const Z1 = A - 2,
    Vq = (q) => (q <= Z1 ? q : Z1 + (q - Z1) * p.last),
    Qv = (v) => (v <= Z1 ? v : Z1 + (v - Z1) / p.last),
    toY = (n) => (n <= Z1 ? n : Z1 + (n - Z1) * p.leg) * z,
    toN = (y) => ((y /= z), x(y <= Z1 ? y : Z1 + (y - Z1) / p.leg, 0, A - 1)),
    end01 = () => x((va - Z1) / p.last),
    put = (v) => ((va = v), (M = v <= Z1 ? v : A - 1 - Math.pow(1 - end01(), p.last)));
  /* 要走去哪：手指按著就跟著手指，其他時候一開始捲就直接走向那個方向的下一站，不用等捲動停下來 */
  const aim = () => {
    if (hold) return Vq(N);
    if (Ie || gt) return Vq(Nt(N));
    return Vq(p.dwell && !Y.matches && gs >= 0 ? gs : want());
  };
  /* 捲軸指的那一站 */
  const want = () => {
    const r = Math.min(0.07, 60 / (z * (N > Z1 ? p.leg : 1)));
    return x(ne > 0 ? Math.ceil(N - r) : Math.floor(N + r), 0, A - 1);
  };
  /* 每一格看一次現在放行到第幾站（gs）：一次只往前一站，不管捲多大力；到站先停 p.dwell，停的時候還在捲（或又捲了）才去下一站。
     手指放開以後的慣性不算「還在捲」，所以手機一滑就是一顆。還在路上就往回捲：馬上回頭。點選單、刻度、按鍵不經過這裡，直接過去 */
  let gs = -1, came = 0, ask = 0, byHand = !1; /* -1 ＝ 還沒開始：第一格照捲軸 */
  const gate = (t) => {
    if (hold || gt || u) return;
    if (gs < 0) gs = want();
    if (Ie) return void ((byHand = !0), (gs = want()), (came = ask = 0));
    const s = Qv(va), to = want(), d = Math.sign(to - gs);
    if (!came && Math.abs(s - gs) < p.near) came = t;
    if (d && !came && (gs - s) * d < 0) return void ((gs = d > 0 ? Math.ceil(s) : Math.floor(s)), (ask = 0)); /* 回頭 */
    if (d && came && Pe > came + 34 && !byHand) ask = d;
    if (ask && came && t - came >= p.dwell) ((gs = x(gs + ask, 0, A - 1)), (came = ask = 0));
    /* 手機：慣性跑過頭就收回來，下一次手指放上去才會從這一站接著走（畫面看的是 gs，看不出來） */
    if (byHand && Math.abs(N - gs) > 0.3 && (N - gs) * ne > 0) (scrollTo(0, on(gs)), (ae = y0 = scrollY), (N = toN(ae)));
  };
  const pass = (n) => ((gs = Math.round(n)), (came = ask = 0));
  let M = 0,
    N = 0,
    va = 0,
    hold = !1,
    U = 0,
    mt = 20,
    et = 0,
    Ae = 0,
    an = 0,
    gt = !1,
    jt = [0, 0],
    nt = [0, 0],
    at = null,
    yt = null,
    u = null,
    rn = null,
    Vt = null,
    da = 0,
    wt = [],
    pa = 0,
    Kt = !1,
    ma = !1,
    xt = 0,
    Pt = 0,
    It = { t: 9, z: [0, 0, 0, 0] },
    sn = [0.3, 0.5, 0.5, 0.5],
    _e = 0,
    Zt = 1;
  /* 依序進場（start）：intro ＝ 走到哪裡；ghosts ＝ 還沒預演的站，bare ＝ 只畫海（拍第一張圖用） */
  let intro = null, ghosts = [], bare = !1;
  function enter(a) {
    if (!g[0].s) return;
    const e = (intro.t += a), q = x(e / ENTER.rise);
    ((intro.k = 1 - Math.pow(1 - q, 3.2)), (intro.dew = w(ENTER.dew[0], ENTER.dew[1], e)));
    e > ENTER.end && (intro = null);
  }
  /* 預演：同一格裡先畫別的站、再畫回現在這一站，螢幕上只看得到後面這張。第一次畫到才要準備的東西，就不會等到滑過去才頓 */
  function ghost(q) {
    const s = [N, va, M, _];
    ((N = q), put(Vq(q)), (_ = Math.round(q)), dn(), gather && gather.step(0.016, end01(), h, f, !1, nt), ee(), ([N, va, M, _] = s));
  }
  const j = () => {
      !Ae && Q && !O.hidden && !gt && !Ge && (Ae = requestAnimationFrame(gn));
    },
    B = () => {
      ((an = performance.now()), pace < 0.05 && (pace = 0.05), j());
    },
    on = (t) => Math.round(toY(t)),
    Te = () => (q ? 0.52 : 0.8) * f,
    Qt = (t) => {
      const e = Ce(t.e.dataset.f || ".5 .5 / .5 .5", q ? 1 : 0);
      return [(e[0] - 0.5) * ot[0], (e[1] - 0.5) * ot[1]];
    },
    ln = (t) => Ce(t.e.dataset.shade || ".6 / .8", q ? 1 : 0)[0];
  function Zn(t, e) {
    const n = t.src,
      r = Qt(t.o),
      a = G(n.x, h / 2 + x(r[0], -0.3 * h, 0.3 * h), 0.74),
      i = G(n.y, f * 0.5 + r[1] * 0.5, 0.82),
      o = Math.hypot(Math.max(a, h - a), Math.max(i, f - i)),
      l = t.open ? o * 1.34 + 0.1 * f : o + 0.2 * f,
      c = w(0, 0.62, e);
    return { x: G(n.x, a, c), y: G(n.y, i, c), R: n.R + (l - n.R) * e };
  }
  const Le = () => {
      const t = It.t / p.settle;
      if (t >= 1) return [0, 0, 0, 0];
      const e = Ue(t);
      return [It.z[0], It.z[1], p.mag * e, (p.stream * e * f) / 1e3];
    },
    Qn = (t, e) => {
      const n = (1 + t[2]) * (1 + e[2]) - 1,
        r = (a) => (Math.abs(n) < 1e-6 ? 0 : (t[a] * t[2] * (1 + e[2]) + e[a] * e[2]) / n);
      return [r(0), r(1), n, t[3] + e[3]];
    },
    cn = (t) => ({ x: t.x, y: t.y, R: t.R, w: t.el || [0, 0, 0, 0] });
  function fn(t) {
    return Q && t && (t.t || t.s) && k.lens?.u;
  }
  let ct = null;
  function rt(t, { seatOf: e = !1, push: n = !0 } = {}) {
    if (!t?.pic || $ || (u && u.o === t && u.open)) return;
    if (u && !u.full) {
      ct = { o: t, seatOf: e };
      return;
    }
    if (!fn(t)) {
      ((ct = { o: t, seatOf: e, push: n }), ht(t), Tt(t), j());
      return;
    }
    ht(t);
    const r = u?.o || null,
      a = e ? g.indexOf(t) : -1;
    re(null);
    const i = a >= 0 ? { ...be[a], w: [0, 0, 0, 0] } : t.seen && t.R > 4 ? cn(t) : { x: h * (0.5 + 0.1 * t.r), y: f * 0.5, R: 6, w: [0, 0, 0, 0] },
      o = u;
    if (
      ((u = { o: t, from: r, open: !0, t: 0, src: i, k: a, said: !1, full: !1, w: i.w, sh: 0, tu: a >= 0 ? [0, 0] : [t.tx, t.ty], R0: i.R, hv: t.hv }),
      r ? Jt(r, 0) : (te(b[_], !0), b.forEach((l) => l !== b[_] && l.seen0 && te(l, !0))),
      F.classList.add("is-open"),
      (it.inert = !1),
      ui.view(!0),
      hn(),
      Y.matches)
    )
      return Se(() => {
        u.t = 9;
      });
    (n && !o ? history.pushState({ go: t.id }, "", "#" + t.id) : history.replaceState({ go: t.id }, "", "#" + t.id), B());
  }
  function V({ then: t = 0, back: e = !1 } = {}) {
    if (!u) return;
    const n = u;
    if (!n.open) {
      t && (n.then = t);
      return;
    }
    if ((!e && history.state?.go && ((n.quiet = !0), history.back()), !$)) {
      if ((st(n.o.i), Jt(n.o, 0), Y.matches))
        return Se(() => {
          ((u = null), F.classList.remove("is-open"), (it.inert = !0), ui.view(!1), Bt(n.o));
        });
      (n.full
        ? (u = { o: n.o, from: null, open: !1, t: 0, src: null, k: -1, full: !1, w: [0, 0, 0, 0], sh: Pt, life: w(0, 1, xt), then: t, tu: [0, 0], hv: 0 })
        : ((n.rev = !0), (n.then = t)),
        (xt = 0),
        F.classList.remove("is-open"),
        (it.inert = !0),
        ui.view(!1),
        hn(),
        B());
    }
  }
  function st(t) {
    ((N = t), pass(t), put(Vq(t)), (U = 0), (_ = t), scrollTo(0, on(t)), (ae = y0 = scrollY));
  }
  function Se(t) {
    const e = E.cloneNode();
    (e.removeAttribute("id"),
      Q && (ee(), e.getContext("2d").drawImage(E, 0, 0)),
      (e.className = "was"),
      E.after(e),
      t(),
      j(),
      e.animate({ opacity: [1, 0] }, { duration: 250, easing: "ease-in-out", fill: "forwards" }).finished.then(() => e.remove()));
  }
  const un = new Map();
  function Jt(t, e) {
    const n = t.full.classList;
    (clearTimeout(un.get(t)),
      e
        ? (n.remove("is-out"), t.full.offsetWidth, n.add("is-in"), (t.full.inert = !1), (Gt.textContent = t.e.getAttribute("aria-label")))
        : n.contains("is-in") &&
          (n.remove("is-in"),
          n.add("is-out"),
          (t.full.inert = !0),
          un.set(
            t,
            setTimeout(() => n.remove("is-out"), 640),
          )));
  }
  function te(t, e) {
    (t.way.classList.remove("drop"), t.way.classList.toggle("lift", e));
  }
  function Bt(t) {
    if ((b.forEach((n) => n.way.classList.remove("lift")), Y.matches)) return;
    const e = t.way.classList;
    (t.L.forEach((n) => {
      ((n.style.transform = "translate3d(0,112%,0)"), (n.style.opacity = 0));
    }),
      t.go && (t.go.style.opacity = 0),
      t.way.offsetWidth,
      e.add("drop"),
      (t.last = "?"),
      (t.held = performance.now() + 1500),
      t.L.forEach((n) => {
        ((n.style.transform = "none"), (n.style.opacity = 1));
      }),
      t.go && (t.go.style.opacity = 1),
      setTimeout(() => e.remove("drop"), 1500));
  }
  function hn() {
    const t = u?.open ? u.o : null,
      e = g.indexOf(t);
    (de.forEach((n, r) => (r === e ? n.setAttribute("aria-current", "true") : n.removeAttribute("aria-current"))),
      Oe &&
        setTimeout(() => {
          (ve(), j());
        }, 820));
  }
  function Jn(t, e) {
    const n = !t.pic,
      r = t.i === 0,
      a = t.i === A - 1,
      i = r ? 1 : a ? (gather?.ready ? gather.words : w(-0.42, -0.14, e)) : w(-0.34, -0.05, e),
      o = a ? 0 : w(p.rest, r ? 0.22 : 0.19, e),
      l = i > 0.001 && o < 0.999,
      c = l ? i.toFixed(3) + o.toFixed(3) : "";
    if (t.last === c || (t.held && performance.now() < t.held && l)) return;
    ((t.held = 0), (t.last = c));
    const m = t.e.classList;
    m.toggle("is-on", l);
    const d = l && i > 0.9 && o < 0.3;
    if ((d !== t.liv && ((t.liv = d), m.toggle("is-live", d), (t.way.inert = !d)), !l)) return;
    const v = o * o * (3 - 2 * o),
      C = n ? 0 : -t.r,
      D = h / f < 1,
      P =
        i > 0.999 && o < 0.001
          ? "none"
          : `translate3d(${(C * (D ? 0 : 0.16) * v * h).toFixed(1)}px,${((1 - i) * 0.035 * f - (n ? -0.05 : D ? -0.02 : 0) * v * f).toFixed(1)}px,${(-260 * (1 - i) + 330 * v).toFixed(1)}px) rotateY(${(C * (D ? 0 : 1) * (9 * (1 - i) - 10 * v)).toFixed(2)}deg)`;
    ((t.way.style.transform = P), (t.way.style.opacity = o < 0.001 ? 1 : (1 - w(0.1, 0.86, o)).toFixed(3)));
    const kt = t.L.length;
    (t.L.forEach((bt, Fe) => {
      const Ut = x((i - Fe * 0.055) / (1 - (kt - 1) * 0.055 - 0.02)),
        Ct = 1 - Math.pow(1 - Ut, 2.2);
      ((bt.style.transform = Ct > 0.998 ? "none" : `translate3d(0,${(112 * (1 - Ct)).toFixed(2)}%,0)`), (bt.style.opacity = w(0, 0.5, Ut).toFixed(3)));
    }),
      t.go && (t.go.style.opacity = w(0.62, 0.98, i).toFixed(3)));
  }
  function dn() {
    const t = Xt(M),
      e = Wt(t),
      n = { pos: [...e.pos], yaw: e.yaw - nt[0] * p.mouse, pitch: e.pitch - nt[1] * p.mouse * 0.7, roll: e.roll || 0, fov: xe, aspect: h / f };
    ((rn = n), (Vt = Ke(n)));
    for (const r of g) {
      const a = r.at - t,
        i = r.i - M;
      if (a < -3 || i > 3) {
        ((r.seen = !1), (r.ga = null));
        continue;
      }
      r.ga = null;
      const o = r.push * w(W * 0.96, W * 0.06, a) * r.r,
        l = [1, 2, 3].map((v) => w(v - 1, v, i)),
        c = r.off,
        m = Math.sin(mt * 0.7 + r.i * 1.9) * 0.035,
        d = [0, 1, 2].map((v) => r.w0[v] + r.side[v] * o + c[0][v] * l[0] + (c[1][v] - c[0][v]) * l[1] + (c[2][v] - c[1][v]) * l[2] + (v === 1 ? m : 0));
      if (intro && r.i === 1) { const v = 1 - intro.k; ((d[1] += (ENTER.from * v * f * Ht(Vt, d)[2]) / T), (d[0] += Math.sin(intro.t * 3.1) * 0.05 * v)); }
      ((r.w3 = d), (r.c = Ht(Vt, d)), mn(r), (r.dist = Math.hypot(...r.c)));
 }
    if (gather?.on) for (const r of g) follow(r, gather.ball(r.i - 1));
  }
  /* 最後一顆球不離開畫面：從它停的地方直接滑進圈裡（倒回去也是滑回原位） */
  function rest(r) {
    const m = Z1 + 0.04 * (1 - Math.exp(-(M - Z1) / 0.04)),
      t = Xt(m),
      e = Wt(t),
      o = r.push * w(W * 0.96, W * 0.06, r.at - t) * r.r,
      b = Math.sin(mt * 0.7 + r.i * 1.9) * 0.035;
    return Ht(
      Ke({ pos: [...e.pos], yaw: e.yaw - nt[0] * p.mouse, pitch: e.pitch - nt[1] * p.mouse * 0.7, roll: e.roll || 0, fov: xe, aspect: h / f }),
      [0, 1, 2].map((v) => r.w0[v] + r.side[v] * o + (v === 1 ? b : 0)),
    );
  }
  /* 結尾：四顆球照 gather.js 的位置走（換回鏡頭前面的一顆球，這樣畫法和點擊都和平常一樣） */
  function follow(r, q) {
    r.ga = q.a;
    if (q.a < 0.004) return void (r.seen = !1);
    const D = (p.R * T) / Math.max(q.R, 1);
    let c = [((q.x - h / 2) / T) * D, ((f / 2 - q.y) / T) * D, -D];
    if (q.k < 1) c = rest(r).map((v, i) => G(v, c[i], q.k));
    ((r.c = c), mn(r), (r.dist = Math.hypot(...c)), (r.ax *= 1 - q.k), (r.ay *= 1 - q.k));
  }
  const pn = (t, e, n) => {
    const r = e * e - n * n,
      a = t * t + r;
    if (e <= n * 1.02 || a <= 0) return null;
    const i = n * Math.sqrt(a);
    return [(t * e - i) / r, (t * e + i) / r];
  };
  function mn(t) {
    const [e, n, r] = t.c,
      a = -r,
      i = Math.hypot(e, n, r),
      o = p.R / i;
    if (((t.seen = a > -p.R && o < 0.985), !t.seen)) return;
    const l = pn(e, a, p.R),
      c = pn(n, a, p.R);
    if (
      ((t.box = [
        l ? 0.5 * h + l[0] * T : e > 0 ? 0.5 * h : -9,
        c ? 0.5 * f - c[1] * T : -9,
        l ? 0.5 * h + l[1] * T : e > 0 ? h + 9 : 0.5 * h,
        c ? 0.5 * f - c[0] * T : f + 9,
      ]),
      !l && Math.abs(e) < p.R * 1.3 && ((t.box[0] = -9), (t.box[2] = h + 9)),
      t.box[2] < 0 || t.box[0] > h || t.box[3] < 0 || t.box[1] > f)
    ) {
      t.seen = !1;
      return;
    }
    const m = a / i,
      d = m * m - o * o;
    if (d > 0.02) {
      const kt = (T * o * Math.sqrt(1 - o * o)) / d,
        bt = (T * o) / Math.sqrt(d),
        Fe = Math.hypot(e, n) / a,
        Ut = (T * Fe * (1 / 1) * (m * m)) / d,
        Ct = Math.atan2(-n, e),
        Ln = (kt - bt) / (kt + bt),
        Sn = Math.hypot(e, n) || 1;
      ((t.x = 0.5 * h + (e / Sn) * Ut), (t.y = 0.5 * f - (n / Sn) * Ut), (t.R = (kt + bt) / 2), (t.el = [Ln * Math.cos(2 * Ct), Ln * Math.sin(2 * Ct), 0, 0]));
    } else t.R = 0;
    const v = Math.atan2(e, a) - t.a0[0],
      C = Math.atan2(n, a) - t.a0[1],
      D = yt === t && at && t.R ? x((at[0] - t.x) / t.R, -1.2, 1.2) * 0.075 * f : 0,
      P = yt === t && at && t.R ? x((at[1] - t.y) / t.R, -1.2, 1.2) * 0.06 * f : 0;
    ((t.gx = D), (t.gy = P), (t.ax = v * f * 0.62), (t.ay = -C * f * 0.5));
  }
  /* 開場只看得到第一顆；往前游，後面的才從水裡浮出來 */
  const shy = (r) => (r.i > 1 ? w(p.show[0], p.show[1], M) : 1);
  /* 小水滴不壓到字、球、LOGO：太近就淡掉 */
  const free = (px, py, pr, d) => {
    let o = w(-10, 70, py - pr - (h / f < 1 ? 78 : 98)); // 上面那一條細線附近也讓開
    const t = b[_],
      a = t.rc,
      see = 1 - w(0.08, 0.34, Math.abs(M - _));
    if (a && see > 0.001) {
      const m = Math.hypot(Math.max(a[0] - px, 0, px - a[2]), Math.max(a[1] - py, 0, py - a[3])) - pr;
      o *= 1 - see * (1 - w(4, 44, m));
    }
    for (const r of g) if (r.seen && r.R > 3) o *= 1 - (r.ga ?? 1) * shy(r) * (1 - w(-2, 30, Math.hypot(px - r.x, py - r.y) - r.R - pr));
    /* 左邊的刻度尺、右邊的圓盤也讓開 */
    if (ui.left && h / f >= 1) {
      const y0 = Math.max(0, Math.abs(py - f / 2) - 0.2 * f);
      o *= w(4, 40, Math.hypot(Math.max(0, px - ui.left), y0) - pr) * w(4, 40, Math.hypot(Math.max(0, (ui.right || h) - px), y0) - pr);
    }
    if (bare) return 0;
    if (intro) o *= intro.dew;
    const G0 = gather?.on && gather.room;
    return (G0 && (o *= 1 - G0[3] * (1 - w(0, 40, Math.hypot(px - G0[0], py - G0[1]) - G0[2] - pr))), o);
  };
  function gn(t) {
    Ae = 0;
    (seeY(), gate(t));
    const e = t - an > p.idle,
      n = Math.abs(aim() - va) > 2e-4 || Math.abs(U) > 0.001 || (u && !u.full) || gather?.busy,
      r = t - et;
    /* 停著而且手也沒動：一秒 30 張，和首頁、關於我們一樣（2027-01-02）；滑鼠一動就回到原本的張數 */
    const calm_ = !n && !intro && !ghosts.length && t - an > 900;
    if (!n && et && r < (calm_ ? 26 : 11)) return j();
    /* 一定要在上面那行後面：這一格確定會重畫，預演的畫面才不會漏出來 */
    if (ghosts.length && !u && t > ghosts.at) (ghosts.at = t + 48, ghost(ghosts.shift()));
    const a = et ? Math.min(0.034, r / 1e3) : 0.016;
    (et && n && r < 200 && wt.push(r), (et = t), !Y.matches && !Bn && ((pace += ((t - an > p.rest0 ? 0 : 1) - pace) * (1 - Math.exp(-(a > 0.033 ? Math.min(0.3, r / 1e3) : a) * 1.6))), (mt += a * pace)), !n && wt.length > 90 && na(), ca(t));
    if (!u?.full)
      if (Y.matches) {
        const c = Math.min(A - 1, Math.round(N));
        (Math.round(M) !== c &&
          Se(() => put(Vq(c))),
          put(Vq(c)));
      } else {
        const c = aim(),
          m = p.follow,
          d = a / 2;
        for (let v = 0; v < 2; v++) {
          const C = c - va,
            D = (p.top + 1.2 * Math.max(0, Math.abs(Qv(c) - Qv(va)) - 1)) * (C < 0 ? 1 + (p.back - 1) * w(Z1, Z1 + 0.6, va) : 1);
          let P = C * m * m - 2 * m * U;
          (P * C > 0 && (P = x(P, -p.push, p.push)), (U = x(U + P * d, -D, D)), put(va + U * d));
        }
        Math.abs(c - va) < 5e-5 && Math.abs(U) < 1e-4 && (put(c), (U = 0));
      }
    intro && enter(a);
    Math.abs(U) > 0.02 && (Zt = Math.sign(U));
    const i = x(Math.round(M), 0, A - 1);
    i !== _ && ((_ = i), Yt(Zt), u || (Gt.textContent = b[i].e.getAttribute("aria-label")));
    const o = 1 - Math.exp(-a * 3);
    if (((nt[0] += (jt[0] - nt[0]) * o), (nt[1] += (jt[1] - nt[1]) * o), ct && (!u || u.full) && fn(ct.o))) {
      const c = ct;
      ((ct = null), rt(c.o, c));
    }
    const l = u && u.full;
    if (((It.t += a), (xt = Math.min(1, xt + a * 0.45)), !l)) {
      dn();
      for (const c of g) {
        const m = yt === c && !u ? 1 : 0,
          d = 1 - Math.exp(-a * 5);
        ((c.hv += (m - c.hv) * d),
          (c.hx = (c.hx || 0) + ((c.gx || 0) - (c.hx || 0)) * d),
          (c.hy = (c.hy || 0) + ((c.gy || 0) - (c.hy || 0)) * d),
          (c.tx = (c.ax || 0) + c.hx),
          (c.ty = (c.ay || 0) + c.hy),
          c.up != null && c.up < 1 && (c.up = Math.min(1, c.up + a / 0.7)),
          c.s == null && c.i - M < 3.7 && Tt(c));
      }
      y.need(Xt(M), Zt);
    }
    if (!l && gather) gather.step(a, end01(), h, f, Y.matches, nt);
    if (!l && drops) ((drops.extra = gather?.on ? gather.beads || [] : []), drops.step(Vt, T, h, f, mt, w(p.dew[0], p.dew[1], M), free));
    for (const c of g) c.t && c.f < 1 && (c.f = Math.min(1, c.f + a / 0.25));
    if ((u && aa(a), (!u || !u.full) && b.forEach((c) => Jn(c, M - c.i)), oa(), fa(), ea(a), ee(), (ke && e && l && !n) || (!n && pace < 0.004 && t - an > p.rest0))) {
      et = 0;
      return;
    }
    calm_ ? (clearTimeout(napT), (napT = setTimeout(j, 26))) : j();
  }
  const ta = H === "sea" ? [0.62, 0.66] : [1, 0.95];
  function ea() {
    const t = b[_],
      e = Math.abs(M - _),
      n = h / f < 1;
    if (t.box0 !== h + f * 1e4) {
      t.box0 = h + f * 1e4;
      const r = t.way,
        a = { l: r.offsetLeft, t: r.offsetTop, w: r.offsetWidth, h: r.offsetHeight },
        i = n && t.pic ? a.t + a.h / 2 : a.t;
      t.rc = [a.l, i - a.h / 2, a.l + a.w, i + a.h / 2];
      const o = i / f,
        l = (a.h / 2 + 10) / f;
      t.sh = t.pic
        ? n
          ? [0, 1, o - l - 0.1, o - l + 0.1]
          : t.r > 0
            ? [-1, 0, -0.74, -Math.min(0.44, t.rc[2] / h)]
            : [1, 0, 0.3, Math.max(0.52, t.rc[0] / h)]
        : o < 0.5
          ? [0, -1, -Math.min(0.8, o + l + 0.3), -(o + l - 0.03)]
          : [0, 1, Math.max(0.2, o - l - 0.3), o - l + 0.04];
    }
    ((sn = t.sh), (_e = (1 - w(0.05, 0.3, e)) * ta[t.pic ? 0 : 1] * (t.i ? 1 : 0.78) * (u && u.open && !u.rev ? 1 - w(0, 0.3, u.t) : 1)));
  }
  function na() {
    wt.sort((e, n) => e - n);
    const t = wt[wt.length >> 1];
    (wt = []);
    /* 太慢就把畫面算小一點；算小了也沒有比較快，表示慢的不是畫面（省電模式、別的程式在忙），就退回上一級，不再試 */
    if (slow < 0 || u) return;
    if (slow && t > slow * 0.87) ((slow = -1), (we /= 0.82), gather && (gather.slow = we < 0.99), Me());
    else if (t > 24 && we > 0.6) ((slow = t), (we *= 0.82), gather && (gather.slow = !0), Me());
  }
  function aa(t) {
    const e = u;
    if (e.full) return;
    e.t += t * (e.rev ? -1.5 : 1) * (ct ? 2 : 1);
    const n = e.o,
      r = e.open ? p.open : p.close,
      a = x(e.t / r);
    if (
      (!e.open || e.rev) &&
      (e.k < 0 && n.seen && n.R > 4 ? (e.src = cn(n)) : e.src || (e.src = { x: h / 2, y: f / 2, R: 10, w: [0, 0, 0, 0] }),
      (e.R0 = e.src.R),
      e.then && a > 0.45 && !e.went)
    ) {
      e.went = !0;
      const P = x(n.i + e.then, 0, A - 1);
      setTimeout(() => K(P), 60);
    }
    if (e.rev && e.t <= 0) {
      yn(e);
      return;
    }
    const i = e.open ? Dn(a) : 1 - Fn(a),
      o = Zn(e, i);
    let l = o.R;
    (e.open && !e.rev && (l *= 1 - 0.06 * Math.sin(Math.PI * x(a / 0.17)) * (e.src.R > 60 ? 1 : 0)), (e.g = o), (e.Rn = l), (e.q = a));
    const c = Math.max(0.21 * f, e.R0),
      m = Math.max(0.6 * f, e.R0 * 2),
      d = w(c, m, l),
      v = 1 - w(1.1, 1.9, l / Math.max(e.R0, 1));
    e.wo = e.k < 0 ? e.src.w.map((P) => P * v) : [0, 0, 0, 0];
    const C = e.k < 0 && (!e.open || e.rev) ? [n.tx, n.ty] : e.tu;
    e.shape = [
      G(l, Math.min(l, 0.17 * f), w(Math.max(0.42 * f, e.R0), Math.max(0.92 * f, e.R0 * 2.4), l)),
      w(Math.max(0.22 * f, e.R0), Math.max(0.92 * f, e.R0 * 2.4), l),
      d,
      C,
    ];
    const D = e.open ? Ue(e.t / p.settle) : 0;
    if (
      ((e.zA = e.from ? Le() : [0, 0, 0, 0]),
      (e.zB = [o.x - h / 2, o.y - f / 2, e.open ? p.mag * D : -0.05 * w(0, 0.3, a) * d, ((p.stream * f) / 1e3) * (e.open ? D : 0.5 * w(0, 0.25, a) * d)]),
      e.open || (e.zB = Qn(Le(), e.zB)),
      (e.X = [
        w(Math.max(0.34 * f, e.R0 * 1.12), Math.max(0.8 * f, e.R0 * 2.2), l),
        1,
        ((p.ring * f) / 1e3) * Math.min(1, l / (0.2 * f)) * (e.open ? w(0, 0.15, a) : 1 - w(0.42, 0.74, a)),
        0,
      ]),
      e.open
        ? (e.said && (e.sh += (ln(n) - e.sh) * (1 - Math.exp(-t * 2.6))), (e.lB = 0), (e.sB = e.sh), !e.said && !e.rev && e.t >= p.wordsIn && ((e.said = !0), Jt(n, 1)))
        : ((e.lB = e.life * (1 - w(0, 0.22, a))), (e.sB = e.sh * (1 - w(0.02, 0.3, a))), !e.said && a > 0.5 && !e.then && ((e.said = !0), Bt(n))),
      e.open && !e.rev && o.R - 0.2 * f > Math.hypot(Math.max(o.x, h - o.x), Math.max(o.y, f - o.y)))
    ) {
      ((e.full = !0), (It = { t: e.t, z: [e.zB[0], e.zB[1]] }), (Pt = e.sh), (xt = 0), e.said || ((e.said = !0), Jt(n, 1)), st(n.i));
      const P = g.indexOf(n);
      ht(g[(P + 1) % g.length]).then(() => ht(g[(P + g.length - 1) % g.length]));
    } else !e.open && (a >= 0.985 || (l - e.src.R < 0.5 && a > 0.5)) && yn(e);
  }
  function yn(t) {
    ((u = null),
      (t.rev || (!t.said && !t.then)) && Bt(t.o),
      t.then &&
        b.forEach((e) => {
          (e.way.classList.remove("lift"), (e.last = "?"));
        }),
      (t.o.hv = 0),
      Yt(Zt));
  }
  const wn = (t, e, n, r) => [x(t / h, 0, 1), x(1 - r / f, 0, 1), x(n / h, 0, 1), x(1 - e / f, 0, 1)],
    ra = (t, e, n) => {
      const r = b[_],
        a = r.rc;
      if (t.i <= _ || !r.pic || !a || e[2] > -1) return 1;
      const i = h / 2 + (e[0] * T) / -e[2],
        o = f / 2 - (e[1] * T) / -e[2],
        l = Math.hypot(Math.max(a[0] - i, 0, i - a[2]), Math.max(a[1] - o, 0, o - a[3])) - t.R;
      return 1 - (1 - n) * w(0.02, 0.3, _e) * (1 - w(0, h * 0.03, l));
    };
  function xn(t, e) {
    if (t.up === void 0 || !t.s) return;
    const n = [...t.c],
      r = k.ball;
    let a = t.box;
    if (e) {
      const c = [t.w3[0], 2 * y.water - t.w3[1], t.w3[2]],
        m = { c: Ht(Vt, c), a0: t.a0 };
      if ((mn(m), !m.seen)) return;
      a = m.box;
      const d = f * 0.06;
      ((a = [a[0] - d, a[1] - d, a[2] + d, a[3] + d]), n.splice(0, 3, ...m.c));
    } else a = [a[0] - 2, a[1] - 2, a[2] + 2, a[3] + 2];
    const i = Qt(t),
      o =
        w(0, 1, t.up) * (t.ga ?? ra(t, n, e ? 0.25 : 0)) * shy(t) *
        (t.ga != null ? 1 : 1 - w(2.25, 2.9, t.i - M)) *
        (e && u && u.o === t && u.k < 0 ? 1 - w(0, 0.28, u.Rn ? (u.Rn - u.R0) / (0.5 * f) : 0) : 1);
    if (o < 0.003) return;
    (L(1, t.t || ut), L(2, t.s));
    const l = t.R * tt > 150;
    (_t(r, {
      T: mt,
      bx: wn(...a),
      c0: [...n, p.R * (1 + 0.03 * t.hv)],
      fo: [i[0], i[1], Te() * t.wide, t.i],
      md: [0, e ? 1 : 0, o, e ? 0.3 : t.hv],
      S: [h, f],
      cv: ot,
      tu: [t.tx, t.ty], ql, f: T,
      mt: t.ga != null ? 0 : Math.max(0, t.dist - W * 0.9) * Je,
      bf: t.t && l ? t.f : 0,
      dim: t.lit,
      cl: t.i === 1 && !e ? 1 - w(p.fill[0], p.fill[1], M) : 0,
    }),
      s.drawArrays(s.TRIANGLE_STRIP, 0, 4));
  }
  function bn(t) {
    (y.draw(rn, mt),
      s.disable(s.BLEND),
      s.disable(s.DEPTH_TEST),
      s.disable(s.CULL_FACE),
      s.disable(s.SCISSOR_TEST),
      s.bindVertexArray(null),
      L(5, De),
      L(6, y.tex),
      s.bindFramebuffer(s.FRAMEBUFFER, t),
      s.viewport(0, 0, E.width, E.height),
      L(0, y.tex),
      _t(k.copy, { w1: sn, wa: [_e, H === "sea" ? (h / f < 1 ? 1.6 : 1.3) : 1] }),
      s.drawArrays(s.TRIANGLES, 0, 3));
    drops?.draw("far", h, f, mt);
    gather?.draw(E, tt, mt, 0.35 + 0.35 * Math.sin(mt * 0.8378));
    const e = (bare ? [] : g).filter((n) => n.seen && n.s && !(intro && !intro.t && n.i === 1)).sort((n, r) => r.dist - n.dist);
    (s.enable(s.BLEND),
      s.blendFuncSeparate(s.SRC_ALPHA, s.ONE_MINUS_SRC_ALPHA, s.ONE, s.ONE_MINUS_SRC_ALPHA),
      s.useProgram(k.ball.p),
      y.bind?.(s, k.ball.p, 8),
      y.water != null && e.forEach((n) => xn(n, !0)),
      e.forEach((n) => {
        (u && u.o === n && u.k < 0 && u.g) || xn(n, !1);
      }),
      s.disable(s.BLEND));
    drops?.draw("near", h, f, mt);
  }
  const sa = () => Math.max(0, Math.log2((q ? 1170 : 2560) / (ot[0] * tt)) - 0.3);
  function ee() {
    if ((!Q && !k.ball?.u) || s.isContextLost()) return;
    const t = u;
    if (!t) {
      bn(null);
      return;
    }
    if (!t.full && !t.from && ((Lt ||= $e(E.width, E.height)), bn(Lt.f), !t.g)) return;
    (s.disable(s.BLEND), s.bindVertexArray(null), s.bindFramebuffer(s.FRAMEBUFFER, null), s.viewport(0, 0, E.width, E.height), L(5, De));
    const e = t.o,
      n = t.full ? e : t.from,
      r = t.g,
      a = Qt(e),
      i = n && (n.t || n.s);
    (L(6, lt.t), L(0, n ? i : Lt.t), L(3, n?.m || ut), L(1, e.t || ut), L(2, e.s || e.t), L(4, e.m || ut));
    const o = t.shape,
      l = !t.full && r;
    (n && (Pt += ((n === e || !t.open ? ln(n) : 0) - Pt) * 0.06),
      s.useProgram(k.lens.p),
      y.bind?.(s, k.lens.p, 8),
      _t(k.lens, {
        ql, la: n ? 0.55 * n.lit[1] : 0,
        T: mt,
        S: [h, f],
        cv: ot,
        mo: [-nt[0] * 9, -nt[1] * 6],
        ld: n && !n.t ? 0 : sa(),
        px: tt,
        tl: q ? 1 : 0,
        sq: Ve,
        bgp: n ? 1 : 0,
        dk: n ? Pt : 0,
        bf: e.t ? e.f : 0,
        lv: [n ? w(0, 1, xt) : 0, t.lB || 0, t.sB || 0, 0],
        zA: t.full ? Le() : t.zA || [0, 0, 0, 0],
        zB: t.zB || [0, 0, 0, 0],
        X: l ? t.X : [0, 0, 0, 0],
        fz: [e.i, l && t.k < 0 && !t.from ? Math.max(0, (e.dist || 0) - W * 0.9) * Je * (1 - o[2]) : 0, ...e.lit],
        ...(l
          ? {
              D: [r.x, r.y, t.Rn, Math.max(o[0], 0.5)],
              E: [G(a[0], r.x - h / 2, o[1]), G(a[1], r.y - f / 2, o[1]), G(Te() * e.wide, 0.2 * f, o[2]), o[2]],
              W: t.wo,
              G: [(t.hv || 0) * (1 - o[2]), 0, o[3][0] * (1 - o[2]), o[3][1] * (1 - o[2])],
            }
          : {}),
      }),
      s.drawArrays(s.TRIANGLES, 0, 3),
      ((F.classList.contains("is-open") && Dt > 0.003) || Dt > 0.003) && ia());
  }
  let Dt = 0;
  function ia() {
    (s.enable(s.BLEND),
      s.blendFuncSeparate(s.SRC_ALPHA, s.ONE_MINUS_SRC_ALPHA, s.ONE, s.ONE_MINUS_SRC_ALPHA),
      g.forEach((t, e) => {
        const n = be[e];
        if (!n || !t.s) return;
        const r = Qt(t);
        (L(2, t.s), L(1, ut));
        const a = e === g.indexOf(u?.o);
        (_t(k.ball, {
          T: mt,
          bx: wn(n.x - n.R - 3, n.y - n.R - 3, n.x + n.R + 3, n.y + n.R + 3),
          c0: [n.x, n.y, 0, n.R],
          fo: [r[0], r[1], Te() * t.wide, e],
          md: [1, 0, Dt, a ? 0.5 : 0],
          S: [h, f],
          cv: ot,
          tu: [0, 0], ql, f: T,
          mt: 0,
          bf: 0,
          dim: t.lit,
        }),
          s.drawArrays(s.TRIANGLE_STRIP, 0, 4));
      }),
      s.disable(s.BLEND));
  }
  /* 介面（ui.js）：走了幾成。看「走到哪」不看鏡頭在哪，最後一段 LOGO 合好的時候剛好 100% */
  function oa() {
    ui.flow(Qv(va));
    Dt += ((u?.full || (u?.open && u.t > 0.85 && !u.rev) ? 1 : 0) - Dt) * 0.1;
  }
  let napT = 0,
    y0 = scrollY,
    yt0 = 0,
    pace = 1,
    slow = 0,
    Pe = 0,
    Ie = !1,
    ne = 1,
    ae = 0;
  /* 捲到哪、往哪個方向。捲動的時候瀏覽器會在每一格最前面先通知（la），所以平常用記下來的那個數字；
     每一格都去問的話，它要先把整頁的樣式和排版算完才能回答（2027-01-02）。每秒還是自己問一次，萬一漏了通知 */
  const seeY = (now) => {
    const t = performance.now() - yt0 > 1e3 || now ? ((yt0 = performance.now()), (y0 = scrollY)) : y0;
    (Math.abs(t - ae) > 0.5 && ((ne = Math.sign(t - ae)), (ae = t), (Pe = performance.now())), (N = toN(t)));
  };
  const la = () => {
    ((Pe = performance.now()), seeY(!0), B());
  };
  function ca(t) {
    if (u || Ie || gt || hold || ask || Y.matches || t - Pe < p.calm || Math.abs(on(Math.round(Qv(aim()))) - y0) < 2) return;
    const a = Math.round(Qv(aim())),
      i = ne;
    (scrollTo(0, on(a)), (ae = y0 = scrollY), (ne = i));
  }
  /* 去第幾站：和用捲的走同一條路、同一個速度，走到一半改主意也接得上 */
  function K(t) {
    if (((t = x(t, 0, A - 1)), $)) return ce[t].scrollIntoView();
    if (Y.matches || Math.abs(Vq(t) - va) < 0.01) return st(t);
    ((N = t), pass(t), (hold = !1), scrollTo(0, on(t)), (ae = y0 = scrollY), (Pe = performance.now()), B());
  }
  const En = (t, e) => {
    if (u || !Vt) return null;
    let n = null;
    for (const r of g)
      if (r.seen && r.s && r.box && shy(r) > 0.5 && (!n || r.dist < n.dist)) {
        const a = (t - 0.5 * h) / T,
          i = (0.5 * f - e) / T,
          o = Math.hypot(a, i, 1),
          l = (a * r.c[0] + i * r.c[1] - r.c[2]) / o;
        l > 0 && r.dist * r.dist - l * l < p.R * p.R && (n = r);
      }
    return n;
  };
  function re(t) {
    t !== yt && ((yt = t), F.classList.toggle("on-ball", !!t), t && ht(t));
  }
  let se = !1;
  function fa() {
    at && se && !u ? re(En(...at)) : yt && !se && re(null);
  }
  (addEventListener(
    "pointermove",
    (t) => {
      t.pointerType === "mouse" &&
        ((at = [t.clientX, t.clientY]), (jt = [(t.clientX / h) * 2 - 1, (t.clientY / f) * 2 - 1]), (se = !t.target.closest?.("a,button,.ux-glass,.cm-menu")), B());
    },
    { passive: !0 },
  ),
    F.addEventListener("pointerleave", () => {
      ((at = null), (se = !1), (jt = [0, 0]), re(null));
    }),
    O.addEventListener("click", (t) => {
      if (t.defaultPrevented || $ || gt) return;
      const e = t.target.closest?.("a,button");
      if (e) {
        e.matches("[data-open]") && (t.preventDefault(), rt(b[Et(e.hash)]));
        return;
      }
      if (t.target.closest(".ux-glass,.cm-menu,.foot")) return;
      B();
      const n = En(t.clientX, t.clientY);
      n && (n.i === _ ? rt(n) : K(n.i));
    }),
    de.forEach((t, e) =>
      t.addEventListener("click", (n) => {
        (n.preventDefault(), u?.o === g[e] ? V() : rt(g[e], { seatOf: !0 }));
      }),
    ));
  const ie = (t) => {
    u?.full && rt(g[(g.indexOf(u.o) + t + g.length) % g.length], { seatOf: !0 });
  };
  (Z("#next").addEventListener("click", () => ie(1)), Z("#prev").addEventListener("click", () => ie(-1)));
  let Rn = 0,
    oe = 0;
  addEventListener(
    "wheel",
    (t) => {
      byHand = !1;
      if ((B(), !(t.ctrlKey || $))) {
        if (u) {
          t.preventDefault();
          const e = performance.now();
          (e - Rn > 200 && (oe = 0), (Rn = e), (oe += t.deltaY), u.open && Math.abs(oe) > 14 && V({ then: Math.sign(oe) }));
          return;
        }
      }
    },
    { passive: !1 },
  );
  let Ft = null;
  (addEventListener(
    "touchstart",
    (t) => {
      (B(), (Ie = !0), (Ft = { x: t.touches[0].clientX, y: t.touches[0].clientY }));
    },
    { passive: !0 },
  ),
    addEventListener(
      "touchmove",
      (t) => {
        if ((B(), !u || $ || (t.cancelable && t.preventDefault(), !Ft))) return;
        const e = Ft.x - t.touches[0].clientX,
          n = Ft.y - t.touches[0].clientY;
        Math.hypot(e, n) < 42 || ((Ft = null), Math.abs(e) > Math.abs(n) ? ie(Math.sign(e)) : V({ then: Math.sign(n) }));
      },
      { passive: !1 },
    ),
    addEventListener("keydown", (t) => {
      if (t.altKey || t.ctrlKey || t.metaKey || gt || $) return;
      const e = t.key;
      if (e === " " && t.target.closest?.("a,button")) return;
      const n = ["ArrowDown", "PageDown", "ArrowRight"].includes(e) || (e === " " && !t.shiftKey) ? 1 : ["ArrowUp", "PageUp", "ArrowLeft", " "].includes(e) ? -1 : 0;
      if (u) {
        if (e === "Escape") V();
        else if (e === "ArrowRight" || e === "ArrowLeft") ie(n);
        else if (n) V({ then: n });
        else return;
        t.preventDefault();
        return;
      }
      if (n) K(Math.round(N) + n);
      else if (e === "Home") K(0);
      else if (e === "End") K(A - 1);
      else if (e === "Enter" && !t.target.closest?.("a,button") && b[_].pic) rt(b[_]);
      else return;
      t.preventDefault();
    }),
    addEventListener("scroll", la, { passive: !0 }));
  for (const t of ["touchend", "touchcancel"])
    addEventListener(
      t,
      (e) => {
        e.touches.length || ((Ie = !1), (Pe = performance.now()));
      },
      { passive: !0 },
    );
  (addEventListener("popstate", (t) => {
    u?.quiet || (u && !history.state?.go ? V({ back: !0 }) : history.state?.go ? rt(b[Et("#" + history.state.go)], { push: !1 }) : location.hash && K(Et(location.hash)));
  }),
    addEventListener("ui-hold", () => {
      gt = !0;
    }),
    addEventListener("ui-free", () => {
      ((gt = !1), (et = 0), B());
    }));
  let An = 0,
    _n = 0;
  const ua = () => {
    const t = innerWidth / innerHeight < 0.75;
    if ($ || !y || (ke && innerWidth === _n && E.offsetHeight === f)) return;
    _n = innerWidth;
    const e = N;
    if (t !== q) {
      ((q = t), J++);
      for (const n of g) {
        for (const r of ["t", "s", "m"]) n[r] && s.deleteTexture(n[r]);
        ((n.t = n.s = n.m = n.job = n.sj = null), (n.f = 0));
      }
      ((ge = Promise.resolve()), g.forEach(Tt), Yt());
    }
    (Me(),
      b.forEach((n) => {
        ((n.box0 = 0), (n.last = "?"));
      }),
      scrollTo(0, toY(e)),
      (N = e),
      Q && (dn(), ee()),
      j());
  };
  (addEventListener("resize", () => {
    (cancelAnimationFrame(An), (An = requestAnimationFrame(ua)));
  }),
    O.addEventListener("visibilitychange", () => {
      ((et = 0), O.hidden || B());
    }),
    E.addEventListener("webglcontextlost", (t) => {
      (t.preventDefault(), (Ge = !0), F.classList.remove("gl-on"));
    }),
    E.addEventListener("webglcontextrestored", () => location.reload()));
  function Be(t) {
    if (Kt) return;
    Kt = !0;
    if (LOAD?.quiet && LOAD.up) return void B();      /* 無縫：標題已經用樣式進來了（play-invest.html） */
    const e = b[_];
    (!Y.matches && e && Bt(e), B());
    const n = t && !Y.matches && I.__TURN__?.zoom ? I.__TURN__.zoom() : 1;
    if (n > 1.0004)
      for (const r of [E, Z(".plate")]) r?.animate([{ transform: `scale(${n})` }, { transform: "none" }], { duration: 900, easing: "cubic-bezier(.3,.5,.5,1)" });
  }
  ((I.__TURN_PAGE__ = {
    water: !0,
    zoom: !0,
    leave() {
      return (b.forEach((t) => te(t, !0)), (Kt = !1), Ot(Y.matches ? 60 : 320));
    },
    enter: Be,
    snap() {
      return !Q || $ ? null : (ee(), E);
    },
  }),
    addEventListener("pageshow", (t) => {
      t.persisted && (b.forEach((e) => te(e, !1)), (Kt = !1), Be());
    }),
    (I.__PAGE__ = {
      S: b,
      K: p,
      n: A,
      get u() {
        return N;
      },
      get z() {
        return M;
      },
      get i() {
        return _;
      },
      go: K,
      jump: (t) => {
        (st(t), B());
      },
      at: (t) => {
        ((N = t), pass(t), put(Vq(t)), (U = 0), (hold = !0), scrollTo(0, toY(t)), B());
      },
      open: (t) => rt(b[t]),
      shut: V,
      get lens() {
        return u;
      },
      get env() {
        return y;
      },
      get gather() {
        return gather;
      },
      goto: (t) => {
        (u && V(), K(Et(t)));
      },
      get px() {
        return tt;
      },
      set bare(v) {
        bare = v;
      },
      set time(v) {
        mt = v;
      },
    }));
  let De;
  function Tn(t) {
    (F.classList.add("is-all"), I.__LOAD__?.done());
    if (t !== "lost") {
      (console.warn("go: no WebGL, plain page.", String(t)), ($ = !0), F.classList.remove("js", "gl-on"));
      for (const e of g) {
        const n = Mt("img", "shot");
        ((n.src = qt + e.pic + ".webp"), (n.alt = ""), (n.loading = "lazy"), e.e.prepend(n), (e.full.inert = e.way.inert = !1));
      }
      I.__READY__ = !0;
    }
  }
  /* 從首頁過來（2026-12-31）：第一格就是首頁水裡那張圖，標題馬上進場，不等 3D；圖照紙條上的時鐘繼續慢慢推近，
     3D 的畫布也跟著同一個大小，畫好了在底下換上來，看不到停住的那一下。直接打開、上一頁回來的都照舊 */
  /* 2027-01-01 載入圓環（turn/load.js）擋著的時候，把整條路先走一遍：每一站的圖、打開水滴的畫法、最後合成 LOGO 的那一段，第一次出現才不會頓 */
  const LOAD = I.__LOAD__?.up ? I.__LOAD__ : null;
  /* 依序進場，秒數從水滴準備好開始算。rise 水滴浮上來多久、from 從中心往下幾個畫面高開始、dew 小水滴幾秒到幾秒浮出來、ui 導覽、左邊刻度、右邊圓盤、下面那些各在幾秒出來、end 全部結束 */
  const ENTER = { rise: 1.7, from: 0.64, dew: [0.5, 1.9], ui: { top: 0, nav: 0.6, rail: 0.85, tele: 1.1, foot: 1.35 }, end: 2.3 };
  function start() {
    const go = () => { const l = []; for (let i = 1; i <= (A - 1) * 2; i++) l.push(i / 2); l.at = performance.now() + 260; ghosts = l; };
    (F.classList.add("gl-on"), I.__TURN__?.parts?.(ENTER.ui, ENTER.end), (intro = { t: 0, k: 0, dew: 0 }), Y.matches && ((intro = null), F.classList.add("is-all")), B(), LOAD.done(), go(), Ye(ze("lens", !0)).catch((d) => console.warn("go:", d)));
  }
  async function rehearse(back) {
    const most = (p, ms) => Promise.race([Promise.resolve(p).catch((e) => console.warn("go:", e)), Ot(ms)]);
    (LOAD.step(0.5), await most(Promise.all([Ye(ze("lens", !0)), ...g.map(Tt)]), 4500), LOAD.step(0.68), await most(Promise.all([ht(b[1]), ht(b[2])]), 1000), LOAD.step(0.76));
    const n = (A - 1) * 2, t0 = performance.now();
    for (let i = 0; i <= n && performance.now() - t0 < 2600 && !$; i++) {
      ((N = i / 2), pass(N), put(Vq(N)), (U = 0), (hold = !0), (_ = Math.round(N)), j(), await vt(), await vt(), LOAD.step(0.76 + (0.2 * i) / n));
    }
    ((hold = !1), clearTimeout(je), st(back), (et = 0), B(), await vt(), await vt(), await vt());
  }
  async function seam() {
    const k = I.__TURN_IN__;
    if (!k?.u || !k.z || Y.matches || location.hash) return;
    if (O.readyState === "loading") await new Promise((r) => O.addEventListener("DOMContentLoaded", r, { once: !0 }));
    if (!I.__TURN__) return;
    for (const [n, o] of k.z)
      for (const r of [E, Z(".plate")]) {
        const a = r?.animate(n, o);
        a && (a.startTime = performance.now() - (Date.now() - k.c), (a.onfinish = () => a.cancel()));
      }
    if (LOAD) return void (Me(), Jn(b[0], 0));
    (Me(), Jn(b[0], 0), await Promise.race([Z(".plate")?.decode?.().catch(() => {}), new Promise((r) => setTimeout(r, 400))]), I.__TURN__.ready({ now: !0 }));
    await new Promise((r) => {
      requestAnimationFrame(() => setTimeout(r));
      setTimeout(r, 200);
    });
  }
  ((async () => {
    ((q = innerWidth / innerHeight < 0.75), (history.scrollRestoration = "manual"));
    await seam();
    const t = location.hash && Et(location.hash);
    history.state?.go && history.replaceState(null, "", location.href);
    const e = "go:" + H,
      n = performance.getEntriesByType("navigation")[0]?.type;
    let r = 0;
    try {
      r = ((n === "reload" || n === "back_forward") && +sessionStorage.getItem(e)) || 0;
    } catch {}
    addEventListener("pagehide", () => {
      try {
        sessionStorage.setItem(e, N.toFixed(3));
      } catch {}
    });
    try {
      if (((s = E.getContext("webgl2", { antialias: !1, depth: !1, alpha: !1, powerPreference: "high-performance" })), !s)) throw "none";
    } catch (a) {
      return Tn(a);
    }
    try {
      ((Rt = s.getExtension("EXT_texture_filter_anisotropic")),
        s.pixelStorei(s.UNPACK_COLORSPACE_CONVERSION_WEBGL, s.NONE),
        (ut = zt(s.LINEAR)),
        s.texImage2D(S, 0, s.RGBA8, 1, 1, 0, s.RGBA, s.UNSIGNED_BYTE, new Uint8Array([0, 60, 0, 255])));
      const a = new Uint8Array(262144);
      let i = 7;
      for (let d = 0; d < a.length; d++) ((i = (Math.imul(i ^ (i >>> 15), 2246822519) + 1013904223) | 0), (a[d] = (i ^ (i >>> 13)) >>> 8));
      ((De = zt(s.LINEAR, s.REPEAT)), s.texImage2D(S, 0, s.RGBA8, 256, 256, 0, s.RGBA, s.UNSIGNED_BYTE, a));
      const o = I.GO_ENV || {},
        l = /[?&]still\b/.test(location.search) || !o[H] ? "still" : H;
      y = await o[l](s, { phone: $t(), stations: A }); gather = I.GO_GATHER?.(s, y) || null; drops = (y.solid && I.GO_DROPS?.(s, y, $t())) || null;
      const c = ["copy", "ball"].map((d) => ze(d, d === "ball"));
      (Me(), r ? st(Math.round(x(r, 0, A - 1))) : t && st(t));
      const m = g.filter((d) => Math.abs(d.i - _ - 0.5) < 1.6 || d.i === _).map(Tt);
      if (LOAD?.quiet) {
        (await Promise.all([y.ready, ...c.map(Ye)]), (Q = !0), gn(performance.now()), (I.__READY__ = !0), await vt(), start());
      } else (await Promise.all([y.ready, ...c.map(Ye), Promise.race([Promise.all(m), Ot(1200)])]),
        (Q = !0),
        gn(performance.now()),
        (I.__READY__ = !0),
        await vt(),
        await vt(),
        /* 換頁過來（2027-01-01）：3D 在圖的後面先跑，連續幾格都順了才換上來 */
        LOAD ? await rehearse(_) : I.__TURN_IN__ && (await I.__TURN__?.calm?.()),
        F.classList.add("gl-on"),
        LOAD || (I.__TURN_IN__ && I.__TURN__) ? B() : Be(),
        LOAD || Ye(ze("lens", !0)).catch((d) => console.warn("go:", d)));
      for (const d of g) Tt(d);
      Yt();
    } catch (a) {
      Tn(a);
    }
    LOAD ? LOAD.done() : I.__TURN_IN__ && (I.__TURN__ ? I.__TURN__.ready() : ["turn-still", "turn-title"].forEach((a) => O.getElementById(a)?.remove()));
  })(),
    O.fonts?.ready.then(() => {
      (b.forEach((t) => {
        t.box0 = 0;
      }),
        y && s && g[0].off && en(),
        ve());
    }));
})();
