/* 周圍的小水滴（2026-12-29）：和 about.html 同一個意思，做出遠近。
   水滴固定在水裡，鏡頭往前游，它們自己從遠處過來、從身邊滑過去：近的大而模糊、快；遠的小而清楚、慢。
   模糊是算出來的（像相機對焦在眼前那顆球上），一滴只畫一個小方塊，不用另外糊整張圖，所以幾乎不花時間。
   畫的順序：遠的 → 投資的球和 LOGO → 近的。碰到字、球、LOGO 就自己淡掉；石頭在前面就被擋住。

   要調的在 LOOK：every 幾公尺一滴（越小越多）、size 大小（公尺）、wide 離中線多遠（公尺）、blur 近的多糊、max 最糊多少（畫面高的幾成）。 */
(() => {
  "use strict";
  const LOOK = { every: 1.18, everyPhone: 1.1, size: [.045, .20], wide: [.75, 4.6], tall: [-1.5, 1.8], far: [13.5, 19], near: [1.15, 2.1], focus: 11, blur: 7.2, max: .034 };
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const MAX = 96, F = 12;
  const VERT = `#version 300 es
layout(location=0) in vec4 a; layout(location=1) in vec4 b; layout(location=2) in vec4 c; uniform vec2 uS; out vec2 q; out vec2 v; flat out vec4 A, B; flat out vec4 M;
void main(){ vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; float e=a.z+a.w*1.25+2.; q=p*e; vec2 s=a.xy+q; v=vec2(s.x/uS.x,1.-s.y/uS.y); A=a; B=b; M=c; gl_Position=vec4(v*2.-1.,0.,1.); }`;
  /* a：畫面上的 x y、半徑、糊多少（像素）；b：濃淡、離鏡頭幾公尺、亂數、亮多少；c：移動時拉長的方向和量、清楚的程度 */
  const FRAG = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 q; in vec2 v; flat in vec4 A, B, M; out vec4 C; uniform sampler2D uPic, uA; uniform vec2 uS; uniform float uLod, uT;
void main(){
  float r=A.z, b=A.w, l=length(q), k=l/r; vec2 n=q/max(l,1e-3);
  float soft=max(b,.65), cov=1.-smoothstep(r-soft,r+soft,l); if(cov<.002)discard;
  /* 清楚的時候是一顆玻璃珠：裡面是倒過來的海、邊上一圈暗再一圈亮；糊掉的時候這些線跟著變寬變淡 */
  float x=min(k,.995), z=sqrt(1.-x*x), bk=clamp(b/r,0.,1.5), sharp=1.-smoothstep(.12,.95,bk);
  vec2 wob=.05*vec2(sin(q.y/r*3.+uT*.9+B.z*7.),cos(q.x/r*3.-uT*.7+B.z*5.))*z, ctr=vec2(A.x/uS.x,1.-A.y/uS.y);
  vec2 g=ctr+(vec2(-n.x,n.y)*x*(.50+.50*x*x)+wob)*vec2(uS.x>uS.y?.36:.5,.44); g=abs(g); g=1.-abs(1.-g);
  float m=clamp(log2(uS.y*.42/r)-.6,0.,6.)+uLod+bk*2.4;
  vec3 c=textureLod(uPic,g,m).rgb, w=textureLod(uPic,v,clamp(log2(1.+b),0.,4.)+uLod).rgb, hi=textureLod(uPic,vec2(clamp(ctr.x,.1,.9),.93),5.+uLod).rgb;
  c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,.9)*1.08+.012; c+=c*c*c*.8*(1.-.6*min(bk,1.));
  float lit=dot(n,vec2(-.62,-.78)), wd=.075+bk*.55, e1=(1.-k)/wd, ring=exp(-e1*e1)/(1.+bk*4.), e2=(1.-k-.17)/(.11+bk*.4), dark=exp(-e2*e2)/(1.+bk*3.);
  c*=1.-.40*dark*(.6+.4*smoothstep(.3,-.9,lit)); c=mix(c,w,smoothstep(.78,1.,x)*.45*sharp);
  c+=(hi*.9+.16)*ring*(.34+.70*smoothstep(-.35,1.,lit)+.42*smoothstep(.35,1.,-lit));
  /* 高光：越糊越散，總量不變 */
  vec2 h=q-vec2(-.62,-.78)*.42*r; float s0=max(r*.085,.7), s2=s0*s0+b*b*.30; c+=vec3(.95,.98,1.)*exp(-dot(h,h)/s2)*min(1.,s0*s0/s2*2.2)*.95;
  /* 散景：圓盤的邊緣亮一點點 */
  c+=hi*.22*smoothstep(.25,1.1,bk)*exp(-pow((k-.80)/.24,2.));
  float D=-22.*log(max(1.-textureLod(uA,v,0.).a,.02)), al=cov*B.x*mix(1.,.80,smoothstep(.2,1.1,bk))*smoothstep(-.25,.35,D-B.y);
  c=mix(c,w*1.10+.02,.55*smoothstep(.25,1.2,bk)); c=mix(c,.90-.34*exp(-(c-.56)/.34),step(.56,c)); c=mix(c,w,(1.-exp(-B.y*.030))*.85); C=vec4(c*B.w,1.)*al; }`;

  window.GO_DROPS = (gl, env, phone) => {
    const P = env.make(VERT, FRAG), D = { LOOK, ready: false, n: 0, extra: [] }, vao = gl.createVertexArray(), buf = gl.createBuffer(), data = new Float32Array(MAX * F);
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, F * 4, i * 16); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null);
    env.done(P).then(() => { gl.useProgram(P.p); gl.uniform1i(P.u.uPic, 0); gl.uniform1i(P.u.uA, 1); D.ready = true; }).catch(e => console.warn("drops:", e));

    /* 沿著路撒：固定的亂數，每次打開都在同一個地方；撒在石頭裡、沙地下的不要 */
    let seed = 20261229; const rnd = () => (seed = seed * 48271 % 2147483647) / 2147483647, all = [];
    for (let s = 3.5, side = 1; s < env.length + 14; s += (phone ? LOOK.everyPhone : LOOK.every) * (.45 + 1.1 * rnd())) {
      side = rnd() < .72 ? -side : side; const c = env.path(Math.min(s, env.length)), lane = rnd() < .5, k = Math.pow(rnd(), 1.35), x = c.pos[0] + side * mix(LOOK.wide[0], lane ? 1.75 : LOOK.wide[1], k), y = c.pos[1] + mix(LOOK.tall[0], LOOK.tall[1], rnd()), z = -s, r = mix(LOOK.size[0] * (lane ? 1.7 : 1), LOOK.size[1], Math.pow(rnd(), lane ? 1.5 : 2.1)), id = rnd();
      if (env.solid(x, y, z, r + .12)) continue; all.push({ x, y, z, r, id, side, a: 0 });
    }
    D.all = all;

    /* 每一格算一次：哪些看得到、在畫面哪裡、多大、多糊、多濃。avoid(x, y, r, d) 回傳 0–1 */
    const far = [], near = []; let box = 0;
    D.step = (V, T, W, H, t, amount, avoid) => {
      far.length = near.length = 0; if (!D.ready || amount < .003) return; const tall = W / H < 1, nar = mix(.30, 1, ss(.45, 1.5, W / H)), cap = LOOK.max * H, vp = V.p, vb = V.b, vr = V.r, vu = V.u, flat = Math.hypot(vb[0], vb[1]);
      /* 路中線在哪只跟畫面的比例有關，記起來，不用每一格替每一滴重算整條路（2027-01-02） */
      if (box !== env.w / env.h) { box = env.w / env.h; for (const o of all) o.cx = env.path(clamp(-o.z, 0, env.length)).pos[0]; }
      for (const o of all) {
        const cx = o.cx, x0 = cx + (o.x - cx) * nar, a0 = x0 - vp[0], b0 = o.y - vp[1], c = o.z - vp[2], d0 = -(a0 * vb[0] + b0 * vb[1] + c * vb[2]), slack = .09 * flat; if (d0 < LOOK.near[0] - slack || d0 > LOOK.far[1] + slack) continue;      /* 晃也晃不進來的先跳過 */
        const bob = t * .42 + o.id * 40, a = x0 + .05 * Math.sin(bob) - vp[0], b = o.y + .07 * Math.sin(bob * .83 + 1) - vp[1], d = -(a * vb[0] + b * vb[1] + c * vb[2]); if (d < LOOK.near[0] || d > LOOK.far[1]) continue;
        const x = W / 2 + (a * vr[0] + b * vr[1] + c * vr[2]) / d * T, y = H / 2 - (a * vu[0] + b * vu[1] + c * vu[2]) / d * T, r = o.r / d * T * (tall ? .82 : 1);
        put(o, x, y, r, d, amount * ss(LOOK.near[0], LOOK.near[1], d) * (1 - ss(LOOK.far[0], LOOK.far[1], d)), avoid, W, H, cap);
      }
      for (const e of D.extra) if (e.a > .003) put(e, e.x, e.y, e.r, e.d, e.a, null, W, H, cap);
      far.sort((a, b) => b.d - a.d); near.sort((a, b) => b.d - a.d);
    };
    function put(o, x, y, r, d, a, avoid, W, H, cap) {
      const z = Math.max(0, Math.abs(LOOK.focus / d - 1) - .12), b = Math.min(z * LOOK.blur * H / 900, cap, r * 1.5); const e = r + b; if (x < -e || x > W + e || y < -e || y > H + e) return;
      if (avoid) a *= avoid(x, y, r + b * .6, d); if (a < .004) return; (d > LOOK.focus * .93 ? far : near).push({ x, y, r, b, a, d, id: o.id, lit: o.lit || 1 });
    }
    D.draw = (list, W, H, time) => {
      const L = list === "far" ? far : near; if (!L.length || !D.ready) return; const n = Math.min(MAX, L.length); D.n = far.length + near.length;
      for (let i = 0; i < n; i++) { const o = L[i]; data.set([o.x, o.y, o.r, o.b, o.a, o.d, o.id, o.lit, 0, 0, 0, 0], i * F); }
      gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, n * F); gl.useProgram(P.p); env.use(0, env.tex); env.use(1, env.depth()); const u = P.u;
      gl.uniform2f(u.uS, W, H); gl.uniform1f(u.uLod, Math.log2(Math.max(.25, env.h / H))); gl.uniform1f(u.uT, time);
      gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.bindVertexArray(null); gl.disable(gl.BLEND);
    };
    return D;
  };
})();
