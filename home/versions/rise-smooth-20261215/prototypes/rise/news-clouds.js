/* 2026-12-22 客戶：「同心圓打開轉場取消，往下滾一樣是俯視海岸礁石，然後雲層進場，雲上面是最新消息的文案跟按鈕，再接地球」。
   雲的材質與畫面（news-earth.js 控制時間與鏡頭）。P：0 PARTNERSHIP 的海 → 2 雲層上的最新消息 → CUT 全雲（這時換到地球那一段）→ 3 全球布局。
   ?neOpen=ring ＝ 前一版的水面圓窗。 */
(() => {
  "use strict";
  const CUT = 2.44, SIZE = 1024;
  const VERT = `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
  // one tileable picture of cloud: R masses, G billows, B wisps, A slow cover
  const BAKE = `
varying vec2 vUv;
vec2 h2(vec2 p,float s){p=vec2(dot(p,vec2(127.1,311.7))+s,dot(p,vec2(269.5,183.3))+s*1.7);return fract(sin(p)*43758.5453)*2.-1.;}
float gn(vec2 x,float per,float s){
  x*=per;vec2 i=floor(x),f=x-i,u=f*f*f*(f*(f*6.-15.)+10.);
  #define C(o) dot(h2(mod(i+o,per),s),f-o)
  return mix(mix(C(vec2(0.,0.)),C(vec2(1.,0.)),u.x),mix(C(vec2(0.,1.)),C(vec2(1.,1.)),u.x),u.y);
}
float fb(vec2 x,float per,float s,float gain){float a=1.,v=0.,n=0.;for(int i=0;i<7;i++){v+=a*gn(x,per,s+float(i)*7.3);n+=a;a*=gain;per*=2.;}return v/n;}
float wo(vec2 x,float per,float s){
  x*=per;vec2 i=floor(x),f=x-i;float d=9.;
  for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++){vec2 o=vec2(float(a),float(b));vec2 r=o+h2(mod(i+o,per),s)*.45+.5-f;d=min(d,dot(r,r));}
  return 1.-min(1.,sqrt(d));
}
void main(){
  vec2 p=vUv;
  vec2 w=vec2(fb(p,3.,11.,.5),fb(p,3.,37.,.5));
  vec2 q=p+w*.16;
  float m=fb(q,4.,3.,.54);
  float bl=wo(q+w*.05,9.,5.)*.55+wo(q+w*.04,19.,9.)*.29+wo(q,41.,15.)*.16;
  float r=.5+m*1.55+(bl-.52)*.42;
  vec2 fl=p+vec2(fb(p,5.,71.,.55),fb(p,5.,93.,.55))*.11;
  float ws=1.-abs(fb(fl,7.,51.,.62))*4.2;
  float g=.5+fb(q+w*.1,17.,61.,.6)*1.5;
  float cv=.5+fb(p,2.,83.,.4)*1.5;
  float di=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;
  gl_FragColor=clamp(vec4(r,mix(bl,g,.45),ws*.5+.5*g,cv)+di,0.,1.);
}`;
  /* H13 cloud (?h13cloud=0): the same six cloud reads and one sea read. The wide shade and the shadow on the sea share one read; the one set free is the
     same picture 2.7 times finer, which breaks the edges and gives the billows their relief. Light through a soft knee, so nothing is cut flat. */
  const H13C = (document.documentElement.hasAttribute("data-h13")&&new URLSearchParams(location.search).get("h13cloud")!=="0");
  const FRAG = `
varying vec2 vUv;
uniform sampler2D sea,cl;
uniform float aspect,clock,over;
uniform vec4 uC;    // cover at the edge, cover in the middle, softness, opacity
uniform vec4 uZ;    // -, near layer size, far layer size, haze
uniform vec3 cLit,cMid,cShade;
const vec2 SUN=vec2(-.62,.78);
float cover(vec2 q){                       // the clouds come in over the edges of the frame, the middle last
  float r=length(q*vec2(1./aspect,1.)*vec2(1.,.92)+vec2(0.,.05))*2.;
  return mix(uC.y,uC.x,smoothstep(.12,1.25,r));
}
float dens(vec2 u,float cv,float lod){
  vec4 t=texture2D(cl,u,lod);
  float d=t.r+(t.a-.5)*.34-(1.-cv);
  d+=((t.g-.5)*.26+(t.b-.55)*.16)*(1.-smoothstep(.05,.6,d));
  return d;
}
void main(){
  vec2 a2=vec2(aspect,1.),q=(vUv-.5)*a2;
  float cv=cover(q);
  vec2 dr=vec2(clock*.0042,clock*.0011);
  // far sheet: the body of the cloud. near sheet: softer, larger, moving faster under the camera
  vec2 u1=q/uZ.z+vec2(.37,.22)+dr;
  vec2 u2=q/uZ.y+vec2(.71,.58)+dr*1.9;
${H13C ? `  vec4 fi=texture2D(cl,mat2(.8253,.5646,-.5646,.8253)*u1*2.7+vec2(.13,.31));
  float fd=(fi.g-.5)*.166+(fi.r-.5)*.036;
  float d1=dens(u1,cv,0.),s1=dens(u1+SUN*.018,cv,1.6),s1b=dens(u1+SUN*.066,cv,2.6);
  float d2=dens(u2,cv-.05,.3)+fd*.4,s2=dens(u2+SUN*.03,cv-.05,2.8);
  d1+=fd*(1.-.65*smoothstep(.1,.8,d1));
  float o1=smoothstep(0.,uC.z,d1),o2=smoothstep(0.,uC.z*1.35,d2);
` : `  float d1=dens(u1,cv,0.),s1=dens(u1+SUN*.018,cv,1.6),s1b=dens(u1+SUN*.05,cv,3.);
  float d2=dens(u2,cv-.05,1.2),s2=dens(u2+SUN*.03,cv-.05,2.6);
  float o1=smoothstep(0.,uC.z,d1),o2=smoothstep(0.,uC.z*1.5,d2);
`}  // light from the upper left: a side that faces it is lit, the side behind a taller part falls into shade
${H13C ? `  float x1=(d1-s1)*2.6+(d1-s1b)*1.7+(fi.g-.5)*.14,l1=.50+x1/(1.+abs(x1));
  float x2=(d2-s2)*2.9+(fi.g-.5)*.1,l2=.54+x2/(1.+abs(x2));
` : `  float l1=clamp(.52+(d1-s1)*1.55+(d1-s1b)*.75,0.,1.);
  float l2=clamp(.56+(d2-s2)*1.5,0.,1.);
`}  vec3 c1=mix(mix(cShade,cMid,smoothstep(0.,.55,l1)),cLit,smoothstep(.5,1.,l1));
  vec3 c2=mix(mix(cShade,cMid,smoothstep(0.,.55,l2)),cLit,smoothstep(.5,1.,l2));
${H13C ? "" : `  c1=mix(c1,cMid,.25*smoothstep(.35,.9,d1));
`}  float A1=o1*uC.w,A2=o2*uC.w*${H13C ? ".68" : ".72"};
  vec3 C=c1*A1;float A=A1;
  C=C*(1.-A2)+c2*A2;A=A+A2-A*A2;
  float gr=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;
  if(over>.5){gl_FragColor=vec4(C/max(A,.001)+gr,A);return;}
  // the same coast, far below: air lies over it, and the clouds' shade
  vec3 S=texture2D(sea,vUv).rgb;
  float sh=smoothstep(0.,uC.z*1.6,${H13C ? "s1b" : "dens(u1+SUN*vec2(1.,1.)*.085,cv,2.4)"})*uC.w;
  S*=1.-.34*sh*(1.-o1);
  S=mix(S,mix(vec3(dot(S,vec3(.3,.59,.11))),S,.6)*.82+cMid*.17,uZ.w);
  gl_FragColor=vec4(S*(1.-A)+C+gr,1.);
}`;
  const clamp = v => Math.max(0, Math.min(1, v)), mix = (a, b, t) => a + (b - a) * t,
    smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  // every value the picture needs, from P alone, so the way back is the same film
  function look(P) {
    const a = smooth(0, 1.6, P), mid = smooth(.3, 1.95, P), full = smooth(2, 2.42, P), part = smooth(0, 1, Math.pow(clamp((P - CUT) / (3 - CUT)), 1.9)), rise = clamp(P / 2),
      e = 1 - Math.pow(1 - rise, 2);
    let edge = mix(.33, .72, a), core = mix(-.22, .55, mid), soft = .42, op = mix(0, .9, smooth(0, .42, P));
    edge = mix(edge, 1.24, full); core = mix(core, 1.24, full); op = mix(op, 1, full); soft = mix(soft, .36, full);
    if (P > CUT) { edge = mix(1.24, .06, part); core = mix(1.24, .16, part); op = 1 - smooth(2.78, 2.992, P); soft = mix(.36, .62, part); }
    const up = Math.max(0, P - 2);
    return { c: [edge, core, soft, op], z: [1, mix(6.4, 2.9, e) * Math.exp(-up * .9), mix(3.6, 1.9, e) * Math.exp(-up * .75), smooth(.2, 1.9, P)] };
  }
  const COL = { lit: [.70, .775, .83], mid: [.505, .59, .66], shade: [.33, .42, .505] };
  // the globe while the clouds clear: the camera is still drawing back from it
  function globe(base, P, W, H) {
    const k = Math.exp(.52 * Math.pow(1 - clamp((P - CUT) / (3 - CUT)), 1.6));
    return { R: base.R * k, cx: W * .5 + (base.cx - W * .5) * k, cy: H * .42 + (base.cy - H * .42) * k, lon: base.lon + 7 * (k - 1), lat: base.lat - 3 * (k - 1), k: 0 };
  }

  let P3 = null;
  const STRIPS = 8;
  function make(T) {
    const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.PlaneGeometry(2, 2),
      rt = new T.WebGLRenderTarget(SIZE, SIZE, { depthBuffer: false, stencilBuffer: false, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true }),
      seaRT = new T.WebGLRenderTarget(1, 1, { depthBuffer: false, generateMipmaps: false }),
      u = { sea: { value: seaRT.texture }, cl: { value: rt.texture }, aspect: { value: 1 }, clock: { value: 0 }, over: { value: 0 }, uC: { value: new T.Vector4() }, uZ: { value: new T.Vector4() }, cLit: { value: new T.Vector3(...COL.lit) }, cMid: { value: new T.Vector3(...COL.mid) }, cShade: { value: new T.Vector3(...COL.shade) } },
      mat = (fragmentShader, uniforms, transparent) => new T.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, transparent, depthTest: false, depthWrite: false, toneMapped: false }),
      mesh = m => { const x = new T.Mesh(quad, m); x.frustumCulled = false; return x; };
    rt.scissorTest = true;
    return { rt, seaRT, cam, u, bake: mesh(mat(BAKE, {}, false)), veil: mesh(mat(FRAG, u, true)), size: new T.Vector2(), strip: 0, ready: false, asked: false };
  }
  // compile in the background, then draw the cloud picture a strip per frame (all at once if it is needed now)
  function prepare(T, renderer, now) {
    const p = P3 ??= make(T);
    if (p.ready) return true;
    if (!p.asked) {
      p.asked = true;
      const done = () => { p.compiled = true; };
      try {
        const a = renderer.compileAsync ? [renderer.compileAsync(p.bake, p.cam), renderer.compileAsync(p.veil, p.cam)] : [renderer.compile(p.bake, p.cam), renderer.compile(p.veil, p.cam)];
        Promise.all(a).then(done, done);
      } catch { done(); }
    }
    if (!p.compiled) return false;
    const prev = renderer.getRenderTarget(), clear = renderer.autoClear, h = SIZE / STRIPS;
    try {
      renderer.autoClear = false;
      do {
        p.rt.scissor.set(0, p.strip * h, SIZE, h);
        p.rt.texture.generateMipmaps = p.strip === STRIPS - 1;
        renderer.setRenderTarget(p.rt); renderer.render(p.bake, p.cam); p.strip++;
      } while (now && p.strip < STRIPS);
    } finally { renderer.autoClear = clear; renderer.setRenderTarget(prev); }
    if (p.strip >= STRIPS) { p.ready = true; p.bake.material.dispose(); }
    return p.ready;
  }
  function draw(T, renderer, scene, camera, earth, time, P, updateOcean) {
    const p = P3, u = p.u, L = look(P), over = P > CUT;
    renderer.getDrawingBufferSize(p.size);
    u.aspect.value = p.size.x / p.size.y; u.clock.value = time; u.uC.value.set(...L.c); u.uZ.value.set(...L.z); u.over.value = over ? 1 : 0;
    const prev = renderer.getRenderTarget(), clear = renderer.autoClear, vis = !!earth?.visible;
    try {
      updateOcean();
      if (over) {
        renderer.render(scene, camera);
        if (L.c[3] > .002) { renderer.autoClear = false; renderer.render(p.veil, p.cam); }
      } else {
        if (earth) earth.visible = false;
        if (P < 2.37) { p.seaRT.setSize(p.size.x, p.size.y); renderer.setRenderTarget(p.seaRT); renderer.render(scene, camera); renderer.setRenderTarget(prev); }
        renderer.render(p.veil, p.cam);
      }
    } finally {
      renderer.autoClear = clear;
      if (earth) earth.visible = vis;
      if (renderer.getRenderTarget() !== prev) renderer.setRenderTarget(prev);
    }
  }
  const release = () => { P3?.seaRT.setSize(1, 1); };
  window.__NEWS_CLOUDS__ = { CUT, SIZE, VERT, BAKE, FRAG, look, COL, globe, prepare, draw, release, get ready() { return !!P3?.ready; } };
})();
