/* 03 PARTNERSHIP → 海面圓窗 → 04 最新消息 → 05 全球布局。?newsEarth=0 保留舊卡片。
   2026-12-21 客戶「按鈕拿掉 往下滾就是 打開 出現文字 再到地球」：EXPLORE NEWS 按鈕拿掉；在 PARTNERSHIP 往下滾（滾輪／觸控上滑／↓ PageDown 空白鍵）
   就一路打開海面 → 出現最新消息文字（中間不再停在 SCROLL TO DISCOVER）；再往下滾到地球。往回滾：地球 → 文字 → 關回 PARTNERSHIP。
   備份：_archive/backups/20261221/scroll-open/
   2026-12-21 晚，客戶「打開是轉場不是地球」：打開改成海面本身的轉場：圓照片變成一面水的透鏡，從照片的大小一路張開到滿版（只有俯視的海，
   看不到地球）；開到底後海退成深藍，地球與 LATEST NEWS 才一起浮現。?neOpen=old ＝ 原本「圓裡看到地球、地球放大」的打開。
   2026-12-22 客戶「同心圓打開轉場取消，往下滾一樣是俯視海岸礁石然後雲層進場，上方是最新消息的文案跟按鈕，再接地球」：
   PARTNERSHIP 往下滾：同一片海岸，雲層從四周進場，文案浮在雲上；再往下滾：升過雲層，雲散開就是全球布局。雲在 news-clouds.js。
   ?neOpen=ring ＝ 前一版水面圓窗。備份：_archive/backups/20261222/news-clouds/ */
(() => {
  "use strict";
  const html = document.documentElement,
    Q = new URLSearchParams(location.search);
  if (Q.get("newsEarth") === "0" || Q.get("set") === "old" || window.__NEWS_EARTH__) return;
  const CL = window.__NEWS_CLOUDS__, CLOUD = !!CL && html.hasAttribute("data-home12") && !["ring", "old"].includes(Q.get("neOpen"));
  // phones: PARTNERSHIP has the round photo only. Hidden from the start, before the sea measures its photos, or the wide one is drawn behind the words
  if (CLOUD) { const st = document.createElement("style"); st.textContent = 'html:not([data-why-road]) #fiWorld [data-strategy="04"] .fiwo-strategy-visual{display:none!important}'; document.head.append(st); }
  const SEA_OPEN = Q.get("neOpen") !== "old"; // 2026-12-21 eve: the opening is the sea's own transition, the globe only after it
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches,
    clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    mix = (a, b, t) => a + (b - a) * t,
    smooth = (a, b, x) => {
      const t = clamp((x - a) / (b - a));
      return t * t * (3 - 2 * t);
    },
    world = () => window.__FLOW2_NEXT__?.world,
    TARGET = { lon: 124, lat: 22.5 }, // facing the sea east of Taiwan, so the glide into 05 is short
    OPEN_MS = 2600, ZOOM_MS = 1850, // 12-21 「整體地球動態速度快一點」 (was 3200 / 2300 / 2000)
      // PARTNERSHIP → open ocean → news words, one move (was 2080 + a stop + 1460)
    CLOSE_MS = 1650,  // news words → back to PARTNERSHIP (was 1460 + 1320)
    READY_HOLD = 450, // a scroll that is still running when PARTNERSHIP settles opens it only after this beat, so the card is seen
    COPY = {
      zh: "最新消息",
      body: "分享公司動態、產業觀察與公益實踐，持續了解恒灝的思考與行動。",
      btn: "查看最新消息",
      href: "news.html", // 12-23 「連過去」: the glass-card news page beside index.html (the page's <base> is this version's folder)
    };

  // where the globe sits while the news is open: centred, behind the words
  const comp = (W, H) =>
    W < H * 0.9 ? { R: Math.min(0.3 * H, 0.46 * W), cx: W * 0.5, cy: H * 0.5 } : { R: Math.min(0.41 * H, 0.31 * W), cx: W * 0.5, cy: H * 0.52 };


  // P = 0 centered photograph, 1 open ocean, 2 news, 3 live global view.
  let P=0, ready=false, active=false, motion=null, frame=0, preloaded=false, readyAt=0;
  // 12-21 night 「全部圓形打開的轉場都改成這種」: why-sea's valley → sea dive hands its round opening here
  // (ST.setHole each frame, canvas-relative [cx,cy,r,u]); while it is fresh the world calls ST.draw and the
  // opening is drawn in the sea's own canvas with this same water edge. ?seaEdge=0 keeps the old ink spread.
  const holeLive=()=>!!ST.hole&&performance.now()-ST.holeAt<160;
  let holeT=0, warmReq=false, cloudReq=false;
  // 2026-12-25 「地球轉多一點」：抵達後地球還在慢慢轉（news-deck-fly.js live）；離開地球這一站就淡出。near：1 停在這一站，0 已經往下捲
  let living=false, near=0, pinSoft=false;
  const ST=window.__EARTH_STAGE__={
    _on:false, deep:0, draw: drawAperture, hole:null, holeAt:0,
    get on(){return this._on||living&&world()?.leg==="sky"||holeLive()||warmReq||cloudReq},
    get veil(){return CLOUD&&this._on}, // the clouds also lie over 05 while they clear
    set on(v){this._on=!!v},
    holeOK:SEA_OPEN,
    setHole(h){if(h&&SEA_OPEN){ST.hole=h;ST.holeAt=performance.now()}else ST.hole=null},
    warm(){if(SEA_OPEN&&!pass?.ready)warmReq=true},
    warmClouds(){if(CLOUD&&!CL.ready)cloudReq=true},
    get(base,W,H){
      // the dive: keep the globe out of sight (the world frames it whenever the stage is on)
      if(CLOUD&&ST._on&&P>CL.CUT)return CL.globe(base,P,W,H);
      if(living&&!ST._on)return CL.live(base,near,W,H);
      if(CLOUD&&ST._on)CL.below?.();
      if(CLOUD&&ST._on||!ST._on&&(holeLive()||warmReq||cloudReq))return {R:1,cx:-4*W,cy:-4*H,lon:base.lon,lat:base.lat,k:0};
      const c=comp(W,H);
      if(P<=2&&SEA_OPEN){
        // 12-21 「打開時候就要看到地球慢慢進場」: the globe comes in during the opening, small and deep,
        // turning and rising into its place as the water clears
        const come=smooth(.1,2,P);
        ST.radius=Math.min(76,H*.14)/H; // the aperture starts at the round photo
        const R=c.R*mix(.9,1,come),cy=c.cy+H*.015*(1-come); // 12-21 「打開時候已經是90% 再慢慢放大到100%」
        ST.globe=[c.cx/W,cy/H,R/H];
        return {R,cx:c.cx,cy,lon:mix(TARGET.lon-12,TARGET.lon,come),lat:mix(TARGET.lat+3,TARGET.lat,come),k:1};
      }
      if(P<=2){
        const pull=smooth(1,2,P);
        const open=clamp(P);
        const start=Math.min(76,H*.14), large=Math.min(1.12*H,1.16*W);
        const radius=mix(start,large,open*(.48+.52*open));
        ST.radius=mix(radius,c.R,pull)/H;
        return {R:ST.radius*H,cx:W*.5,cy:mix(H*.5,c.cy,pull),lon:mix(mix(72,87,open),TARGET.lon,pull),lat:mix(4,TARGET.lat,pull),k:1};
      }
      const k=clamp(3-P);
      // 12-21 「地球到放大這裡轉場很不順暢絲滑」: zoom about the one point both framings share, at an even
      // rate in scale (the centre used to slide in a straight line while the size grew exponentially:
      // slow, then a rush, then a hard stop)
      const R0=c.R,R1=Math.max(1,base.R),R=Math.exp(mix(Math.log(R1),Math.log(R0),k));
      let cx=mix(base.cx,c.cx,k),cy=mix(base.cy,c.cy,k);
      if(Math.abs(R1-R0)>1){
        const ux=(c.cx-base.cx)/(R1-R0),uy=(c.cy-base.cy)/(R1-R0),fx=c.cx+R0*ux,fy=c.cy+R0*uy;
        cx=fx-R*ux;cy=fy-R*uy;
      }
      return {R,cx,cy,lon:mix(base.lon,TARGET.lon,k),lat:mix(base.lat,TARGET.lat,k),k};
    }
  };

  /* H13 dive (?h13dive=0): the lens eases out toward the frame's edge, where it read outside the picture and smeared the border row into bars; what is left is mirrored, the glitter lies with the wind */
  const H13D=(document.documentElement.hasAttribute("data-h13")&&new URLSearchParams(location.search).get("h13dive")!=="0");
  // Only the opening needs a second pass. Reuse the world's renderer, ocean, islands and flock.
  let pass=null;
  function makePass(T){
    const size=new T.Vector2();
    const rt=new T.WebGLRenderTarget(1,1,{depthBuffer:false,generateMipmaps:false});
    const uniforms={sea:{value:rt.texture},aspect:{value:1},radius:{value:0},progress:{value:0},clock:{value:0},globe:{value:new T.Vector3()},mode:{value:0},hole:{value:new T.Vector3()}};
    const mesh=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
      transparent:true,depthTest:false,depthWrite:false,toneMapped:false,uniforms,
      vertexShader:`varying vec2 vUv;
        void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader:SEA_OPEN?`
        varying vec2 vUv;
        uniform sampler2D sea;
        uniform float aspect,radius,progress,clock,mode;
        uniform vec3 globe,hole;
        float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
        float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
          return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
        // 12-21 night 「邊緣的水波反光感覺要更好」 (client crops of the water edge): sunlight glittering on the
        // wavelets: sharp little streaks, taller than wide and leaning a little, that twinkle and crowd on the
        // wave crests, with a soft sheen under them (was random square specks)
        float spark(vec2 q,float t,vec2 sc,float seed){
          ${H13D?"q=mat2(.819,.574,-.574,.819)*q;":""}vec2 g=q*sc; g.x+=g.y*.3;
          vec2 id=floor(g), f=fract(g)-.5;
          float h=hash(id+seed);
          vec2 o=(vec2(hash(id+seed+3.1),hash(id+seed+7.7))-.5)*.5;
          vec2 d=(f-o)/vec2(${H13D?".17,.19+.14*h":".16,.3"});
          float tw=pow(max(0.,sin(t*(1.7+2.6*h)+h*41.)),3.);
          return exp(-dot(d,d))*tw*step(.42,h);
        }
        // a few rounder, softer flashes among the streaks (light caught by a whole wavelet)
        float blob(vec2 q,float t,vec2 sc,float seed){
          vec2 g=q*sc; vec2 id=floor(g), f=fract(g)-.5;
          float h=hash(id+seed);
          vec2 o=(vec2(hash(id+seed+2.3),hash(id+seed+5.9))-.5)*.45;
          vec2 d=(f-o)/vec2(.11,.15);
          float tw=pow(max(0.,sin(t*(1.2+1.8*h)+h*23.)),3.);
          return exp(-dot(d,d))*tw*step(.7,h);
        }
        void main(){
          bool dv=mode>.5;
          vec2 asp=vec2(aspect,1.);
          vec2 q=(vUv-.5)*asp;
          vec2 c=dv?hole.xy:vec2(0.);
          vec2 cu=.5+c/asp;
          vec2 qc=q-c;
          float r=length(qc), p=progress, o=clamp(p,0.,1.);
          float live=1.-smoothstep(.88,1.,o);
          // 2026-12-21 client (client stills): a round opening whose edge is a little sharp but broken up:
          // grit, the water's glints leaking out first, and water rings on the edge.
          float ang=atan(qc.y,qc.x);
          float n=.5*sin(ang*2.+clock*.31)+.3*sin(ang*3.-clock*.23+1.3)+.2*sin(ang*5.+clock*.41+2.1);
          float ring=sin(r*80.-clock*2.6);
          float rr=r*(1.+.07*n)+.006*ring*live;
          float cover=.5*sqrt(aspect*aspect+1.);
          float fw=mix(.03,.06,o);
          float ap=dv?max(hole.z,mix(hole.z,cover*1.09+fw*1.9+.02+length(c),smoothstep(.72,.97,o))):mix(radius*1.15,cover*1.09+fw*1.9+.02,pow(o,1.45));
          float band=exp(-abs(rr-ap)/(fw*1.6))*live;
          // the wavelets: one slow crest field (where the light gathers) and a small wobble that bends the water
          float cr=vnoise(q*vec2(22.,14.)+vec2(clock*.2,-clock*.3))*.6+vnoise(q*vec2(55.,34.)-vec2(clock*.45,clock*.15))*.4;
          vec2 wn=vec2(vnoise(q*28.+vec2(clock*.35,0.)),vnoise(q*28.+vec2(4.7,clock*.3)))-.5;
          // inside: the same sea, gently refracted (and, for the news, sinking and deeper), its glints kept bright
          float z=sqrt(max(.06,1.-(r*r)/max(.0004,ap*ap)));
          float bulge=dv?mix(.22,0.,o):mix(.5,.15,o);${H13D?"vec2 fe=abs(vUv-.5);bulge*=smoothstep(0.,.15,.5-max(fe.x,fe.y));":""}
          float dive=dv?1.:mix(.9,.72,o)*(1.-.10*smoothstep(1.,1.85,p));
          vec2 uvL=cu+(vUv-cu)*dive*(1.+bulge*(2./(1.+z)-1.))+wn*.012*band/asp;${H13D?"uvL=1.-abs(1.-abs(uvL));":""}
          vec3 lens=texture2D(sea,clamp(uvL,.002,.998)).rgb;
          float white=dot(lens,vec3(.24,.57,.19));
          float glint=smoothstep(.42,.9,white);
          // outside: the sea, rippled by the rings and the wavelets near the edge
          vec2 ofs=(qc/max(r,.001))*ring*.006*band/asp+wn*.016*band/asp;
          vec3 raw=texture2D(sea,clamp(vUv+ofs,.002,.998)).rgb;
          // the mask: distance to the edge, broken by fine grit and the glints (bright water arrives first)
          float grit=vnoise(q*38.+vec2(0.,clock*.5))*.65+vnoise(q*120.-vec2(clock*.4,0.))*.35;
          float m=(ap-rr)/fw+(grit-.5)*1.1+(hash(floor(q*260.))-.5)*.12+glint*.6+(cr-.5)*.5;
          float inner=smoothstep(0.,1.,m);
          float edgeZone=inner*(1.-inner)*4.;
          // the light on the water at the edge: glitter on the crests, a soft sheen, broken bright lips
          float crestM=smoothstep(.44,.72,cr+.22*max(0.,ring)*band);
          // mostly on the water side of the edge (light on the surface, not spray over the land)
          float zone=band*(.25+.75*inner)+edgeZone*.9;
          float sp=(spark(q,clock,vec2(150.,50.),0.)+.75*spark(q,clock*1.27,vec2(235.,78.),17.)+.6*blob(q,clock*.9,vec2(70.,46.),29.))*crestM*zone;
          float sheen=smoothstep(.42,.82,cr)*band*.13;
          float lip=edgeZone*smoothstep(.6,.85,cr)*.32;
          float rings=max(0.,ring)*band*(1.-inner);
          vec3 lightC=vec3(.80,.90,1.);
          if(dv){
            // valley → sea: outside is the valley in its own canvas, so only light (and a faint wet shade)
            // is laid over it; inside is the sea as it is
            float L=sp*2.+sheen+lip+glint*glint*edgeZone*.6+rings*.08;
            float sh=band*(1.-inner)*.2;
            vec3 pm=lens*inner+lightC*L;
            float a=clamp(inner+(L+sh)*(1.-inner),0.,1.);
            gl_FragColor=vec4(min(pm/max(a,.001),vec3(1.6)),a);
            return;
          }
          vec3 deep=lens*vec3(.64,.68,.75); // 12-21: the sea's own steel blue, darker (「比這個暗一點」, then 「打開的可以再深一點」)
          deep+=vec3(.75,.88,1.)*pow(smoothstep(.48,.85,white),2.2);
          deep*=mix(.92,1.,smoothstep(0.,1.,r/max(.001,ap)))*mix(1.,.96,o);
          vec3 col=mix(raw,deep,inner);
          // the sea's own whitecaps light up as the edge passes them
          float rawW=dot(raw,vec3(.24,.57,.19));
          float caps=pow(smoothstep(.5,.85,rawW),2.)*band*(1.-inner);
          col+=lightC*(glint*glint*edgeZone*.8+caps*.7+rings*.06+sp*1.9+sheen+lip);
          // then the deep water clears, and the globe and the words come up
          float clear=smoothstep(1.,1.8,p);
          // the globe shows through the deep water inside the opening, slowly (its disk and glow only)
          float gm=1.-smoothstep(globe.z*.97,globe.z*1.12,length(q-globe.xy));
          float see=smoothstep(.05,.8,p)*.85;
          gl_FragColor=vec4(col,(1.-clear)*(1.-inner*gm*see));
        }`:`
        varying vec2 vUv;
        uniform sampler2D sea;
        uniform float aspect,radius,progress,clock;
        void main(){
          vec2 q=(vUv-.5)*vec2(aspect,1.);
          float r=length(q), p=progress;
          float dissolve=smoothstep(.04,.54,p);
          float stillSea=(1.-dissolve)*smoothstep(radius-.014,radius+.005,r);
          float fill=smoothstep(.28,1.,p)*(1.-smoothstep(1.,1.87,p));
          float aperture=fill*min(.625,.424*aspect);
          float wave=sin(q.y*31.+clock*.47)*sin(q.x*22.-clock*.65)+.48*sin(q.x*68.+q.y*54.+clock);
          float edge=r+wave*.012*fill;
          float feather=.016+.105*fill;
          float inner=(1.-smoothstep(aperture-feather,aperture+feather,edge))*smoothstep(0.,.1,fill);
          // The water inside the lens is sampled in spherical coordinates. No grid or hard rim.
          float z=sqrt(max(.08,1.-dot(q,q)/max(.01,radius*radius)));
          vec2 uv=.5+(vUv-.5)*mix(1.34,.90,fill)*(2./(1.+z));
          vec3 raw=texture2D(sea,mix(vUv,clamp(uv,.002,.998),inner)).rgb;
          float white=dot(raw,vec3(.24,.57,.19));
          vec3 ocean=raw*vec3(.32,.55,.80)+vec3(.006,.022,.055);
          ocean+=vec3(.68,.83,1.)*pow(smoothstep(.39,.92,white),2.);
          float light=exp(-abs(edge-aperture)*24.)*.065*fill;
          vec3 photo=mix(raw,ocean,inner)+vec3(.38,.72,1.)*light;
          float mask=max(stillSea,inner);
          float veil=(.17+.18*smoothstep(.35,1.2,r))*(1.-smoothstep(1.,1.94,p));
          float a=mask+veil*(1.-mask);
          vec3 col=mix(vec3(.002,.046,.116),photo,mask/max(.0001,a));
          gl_FragColor=vec4(col,a);
        }`
    }));
    mesh.frustumCulled=false;
    return {rt,mesh,uniforms,size};
  }
  function release(){
    // 12-21 night: keep the compiled shader (compiling it again costs ~60 ms in one frame); free the picture only
    if(CLOUD)CL.release();
    if(!pass)return;
    pass.rt.setSize(1,1);
  }
  // the pass's shader compiles in the background (parallel compile); until it is ready the sea is drawn plainly
  function passReady(T,renderer,camera){
    const ps=pass??=makePass(T);
    if(ps.ready)return true;
    if(!ps.asked){
      ps.asked=true;
      const done=()=>{ps.ready=true};
      try{(renderer.compileAsync?renderer.compileAsync(ps.mesh,camera):Promise.resolve(renderer.compile(ps.mesh,camera))).then(done,done)}catch{done()}
    }
    return false;
  }
  function drawPlain(renderer,scene,camera,earth,updateOcean){
    updateOcean();
    const v=!!earth?.visible;
    if(earth)earth.visible=false;
    renderer.render(scene,camera);
    if(earth)earth.visible=v;
  }
  function drawHole(T,renderer,scene,camera,earth,time,updateOcean){
    if(!passReady(T,renderer,camera)){drawPlain(renderer,scene,camera,earth,updateOcean);return} // why-sea's soft round mask shows it meanwhile
    const {rt,mesh,uniforms:u,size}=pass;
    renderer.getDrawingBufferSize(size);
    rt.setSize(size.x,size.y);
    const h=ST.hole,a=size.x/size.y;
    u.aspect.value=a;u.mode.value=1;u.progress.value=h[3];u.clock.value=time;
    u.hole.value.set((h[0]-.5)*a,.5-h[1],h[2]);
    const prev=renderer.getRenderTarget(),vis=!!earth?.visible;
    try{
      updateOcean();
      if(earth)earth.visible=false;
      renderer.setRenderTarget(rt);
      renderer.render(scene,camera);
      renderer.setRenderTarget(prev);
      renderer.render(mesh,camera);
    }finally{
      if(earth)earth.visible=vis;
      u.mode.value=0;
      if(renderer.getRenderTarget()!==prev)renderer.setRenderTarget(prev);
    }
    clearTimeout(holeT);
    holeT=setTimeout(()=>{if(!ST._on&&!holeLive())release()},1500);
  }
  function drawAperture(T,renderer,scene,camera,earth,background,time,updateOcean){
    if(!ST._on&&holeLive()&&SEA_OPEN){drawHole(T,renderer,scene,camera,earth,time,updateOcean);return}
    if(CLOUD&&ST._on){
      if(CL.prepare(T,renderer,true,scene))CL.draw(T,renderer,scene,camera,earth,time,P,updateOcean);
      else if(P>CL.CUT){updateOcean();renderer.render(scene,camera)}
      else drawPlain(renderer,scene,camera,earth,updateOcean);
      return;
    }
    if(cloudReq&&!warmReq){if(CL.prepare(T,renderer,false,scene))cloudReq=false;drawPlain(renderer,scene,camera,earth,updateOcean);return}
    if(!ST._on&&warmReq){warmReq=false;passReady(T,renderer,camera);drawPlain(renderer,scene,camera,earth,updateOcean);return}
    if(!earth?.visible){updateOcean();renderer.render(scene,camera);return}
    if(SEA_OPEN&&!passReady(T,renderer,camera)){drawPlain(renderer,scene,camera,earth,updateOcean);return}
    const {rt,mesh,uniforms:u,size}=pass??=makePass(T);
    renderer.getDrawingBufferSize(size);
    rt.setSize(size.x,size.y);
    u.aspect.value=size.x/size.y;u.progress.value=P;u.radius.value=ST.radius;u.clock.value=time;
    if(ST.globe)u.globe.value.set((ST.globe[0]-.5)*u.aspect.value,.5-ST.globe[1],ST.globe[2]);
    const prev=renderer.getRenderTarget(),clear=renderer.autoClear;
    try{
      if(P<1.87){
        updateOcean();
        earth.visible=false;
        renderer.setRenderTarget(rt);
        renderer.render(scene,camera);
        renderer.setRenderTarget(prev);
        earth.visible=true;
      }
      renderer.render(background,camera);
      renderer.autoClear=false;
      if(!SEA_OPEN||P>.2)renderer.render(earth,camera);
      renderer.render(mesh,camera);
    }finally{
      renderer.autoClear=clear;
      earth.visible=true;
      if(renderer.getRenderTarget()!==prev)renderer.setRenderTarget(prev);
    }
  }

let root,copyEl,btn,scrim,openButton,scrollButton;
  /* H13 open (?h13open=0): the full-window shade behind the words was painted for the first time in the middle of the clouds' move (one frame of 42-58 ms).
     Under half a level it is on while PARTNERSHIP rests, so it is painted then. */
  const H13U=(document.documentElement.hasAttribute("data-h13")&&new URLSearchParams(location.search).get("h13up")!=="0"),UPNEAR=Math.min(1,Math.max(.01,parseFloat(new URLSearchParams(location.search).get("h13upnear"))||.4));let back=false;
  const H13F=(document.documentElement.hasAttribute("data-h13")&&new URLSearchParams(location.search).get("h13flash")!=="0");
  const H13S=(document.documentElement.hasAttribute("data-h13")&&new URLSearchParams(location.search).get("h13open")!=="0");
  const H13T=(document.documentElement.hasAttribute("data-h13")&&new URLSearchParams(location.search).get("h13read")!=="0");let neBox=null;
  /* H14 news (?h14news=0 = before): the type is read once for each window size, not again in the frame where the words come in,
     and the news layer is made in an idle moment before the sea instead of in the first frame of the dive. */
  const H14N=(document.documentElement.hasAttribute("data-h14")&&new URLSearchParams(location.search).get("h14news")!=="0");let h14Key="";
  function borrowType() {
    if(H14N){const k=innerWidth+"x"+innerHeight+(document.fonts?.status||"");if(k===h14Key)return;h14Key=k}
    // the news column uses 05's own type, read from the live page
    const pick = (sel, el, props) => {
      const src = document.querySelector(sel);
      if (!src || !el) return;
      const cs = getComputedStyle(src);
      for (const p of props) el.style[p] = cs[p];
    };
    pick("#fiwGlobalTitle", copyEl.querySelector(".ne-en"), ["fontFamily", "fontWeight", "letterSpacing", "textTransform", "fontSize", "lineHeight"]); // 12-21 「標題大小跟前面統一」: same size as 05
    pick(".flow-global-title-zh", copyEl.querySelector(".ne-zh"), ["fontFamily", "fontWeight", "letterSpacing", "color"]);
    pick(".flow-global-description", copyEl.querySelector(".ne-body"), ["fontFamily", "fontWeight", "letterSpacing", "color"]);
  }
  function build() {
    if (root) return !0;
    const fw = document.getElementById("fiWorld");
    if (!fw) return !1;
    const st = document.createElement("style");
    st.id = "news-earth-style";
    st.textContent = `
#news-earth{position:fixed;inset:0;z-index:7;pointer-events:none;visibility:hidden}
#news-earth.is-on{visibility:visible}
#news-earth .ne-scrim{position:absolute;inset:0;opacity:0;background:radial-gradient(ellipse 46% 52% at 50% 52%,rgba(4,12,24,.5) 0,rgba(4,12,24,.4) 55%,rgba(4,12,24,.12) 100%)}
#news-earth .ne-copy{position:absolute;left:50%;top:52%;width:min(86vw,980px);transform:translate(-50%,-50%);color:#f5f2ea;text-align:center;text-shadow:0 2px 28px rgba(2,8,18,.45)}
#news-earth .ne-l{display:block;overflow:hidden;padding:.06em 0 .12em}
#news-earth .ne-l>span{display:block;transform:translate3d(0,112%,0);opacity:0;transition:transform .5s cubic-bezier(.55,0,.8,.35),opacity .4s ease}
#news-earth .ne-cta .ne-l{overflow:visible;padding:0}
#news-earth .ne-cta .ne-l>span{transform:translate3d(0,26px,0)}
#news-earth.is-copy .ne-l>span{transform:none;opacity:1;transition:transform 1.2s cubic-bezier(.16,.84,.24,1) calc(var(--i)*90ms + 60ms),opacity .95s ease calc(var(--i)*90ms + 60ms)}
#news-earth .ne-en{margin:0;font-size:clamp(34px,3.35vw,64px);line-height:1.08;font-weight:400;letter-spacing:.01em;text-transform:uppercase;white-space:nowrap}
#news-earth .ne-zh{margin:clamp(18px,2.4vh,26px) 0 0;font-size:clamp(20px,1.4vw,25px);font-weight:500;line-height:1.6;letter-spacing:.09em;font-family:"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif}
#news-earth .ne-body .nw{display:inline-block}
#news-earth .ne-body{margin:14px auto 0;max-width:32em;font-size:clamp(14px,.95vw,16px);line-height:1.95;letter-spacing:.035em;color:#dee8ef;font-family:"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif}
#news-earth .ne-cta{margin-top:clamp(28px,4vh,44px)}
#news-earth .ne-btn{text-shadow:none;display:inline-flex;align-items:center;gap:.85em;padding:1.1em 1.5em 1.1em 1.7em;border-radius:999px;background:rgb(255 255 255 / .1);border:1px solid rgb(255 255 255 / .28);-webkit-backdrop-filter:blur(14px) saturate(125%);backdrop-filter:blur(14px) saturate(125%);color:#fff;text-decoration:none;font:600 clamp(12px,.8vw,14px)/1 "Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif;letter-spacing:.16em;box-shadow:0 10px 28px rgba(2,10,22,.18);transition:transform .35s cubic-bezier(.2,.8,.2,1),box-shadow .35s,background .25s}
#news-earth.is-copy .ne-btn{pointer-events:auto}
#news-earth .ne-btn:hover,#news-earth .ne-btn:focus-visible{transform:translateY(-2px);background:rgb(255 255 255 / .17);box-shadow:0 14px 34px rgba(2,10,22,.26)}
#news-earth .ne-btn:focus-visible{outline:2px solid #7fd0ff;outline-offset:4px}
#news-earth .ne-btn i{display:none} /* 12-21 「前面不用點」 */
#news-earth .ne-btn i::after{content:"";position:absolute;inset:-.45em;border-radius:50%;border:1px solid rgba(255,106,61,.5);animation:ne-ping 2.4s ease-out infinite}
#news-earth .ne-btn svg{width:1.15em;height:1.15em;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;transition:transform .35s}
#news-earth .ne-btn:hover svg{transform:translateX(3px)}
@keyframes ne-ping{0%{transform:scale(.6);opacity:.9}80%,100%{transform:scale(1.6);opacity:0}}
html[data-news-earth] #fiWorld :is(.fiw-viewport,.fiw-pins,.fiw-chapters){opacity:0!important;pointer-events:none!important;transition:opacity .35s}
html[data-news-earth="reveal"] #fiWorld :is(.fiw-viewport,.fiw-pins,.fiw-chapters){opacity:1!important;transition:opacity .9s ease}
@media (max-width:760px),(max-aspect-ratio:9/10){#news-earth .ne-copy{top:50%;width:88vw}#news-earth .ne-en{font-size:clamp(34px,11vw,60px)}#news-earth .ne-cta{margin-top:22px}}

/* The final node alone docks. Keep the other three nodes on their original track. */
html[data-why-road] #fiWorld .wr-node:last-child .wr-text {
  width:min(410px,84vw); left:calc(-64px + 64px * var(--ne-land,0));
}
html[data-why-road] #fiWorld .wr-node:last-child .wr-row {
  width:max-content;max-width:100%;transform:translateX(calc(-50% * var(--ne-land,0)));
}
html[data-why-road] #fiWorld .wr-node:last-child .wr-row:not(.wr-num-row){margin-left:calc(22px * (1 - var(--ne-land,0)))}
html[data-why-road] #fiWorld .wr-node:last-child .wr-text{bottom:110px}
@media(max-height:760px){
 html[data-why-road] #fiWorld .wr-node:last-child .wr-row{margin-bottom:6px}
 html[data-why-road] #fiWorld .wr-node:last-child .wr-title{font-size:30px}
}
#news-earth .ne-open,#news-earth .ne-scroll{
  position:absolute;left:50%;display:flex;align-items:center;justify-content:center;
  background:none;border:none;padding:0;color:white;cursor:pointer!important;pointer-events:none;
  font:600 12px/1.2 "Noto Sans TC",sans-serif;letter-spacing:.15em;white-space:nowrap;
  opacity:0;visibility:hidden;transition:opacity .25s,visibility .25s;touch-action:manipulation
}
#news-earth .ne-open{top:50%;width:196px;height:196px;border-radius:50%;transform:translate(-50%,-50%)}
#news-earth .ne-open .ne-btn{position:absolute;top:calc(100% + 21px);padding:15px 21px;gap:14px;transition:transform .5s,opacity .35s;transform:translateY(10px)}
#news-earth.is-ready .ne-open,#news-earth.is-open .ne-scroll{opacity:1;visibility:visible;pointer-events:auto}
#news-earth.is-ready .ne-open .ne-btn{transform:translateY(0)}
#news-earth .ne-open:hover .ne-btn{transform:translateY(-3px)}
#news-earth .ne-open:hover svg{transform:translateX(4px)}
#news-earth .ne-open:focus-visible,#news-earth .ne-scroll:focus-visible{outline:2px solid white;outline-offset:5px}
#news-earth .ne-scroll{bottom:max(10vh,62px);transform:translateX(-50%);gap:10px;padding:16px;text-shadow:0 2px 6px #051d36}
#news-earth .ne-scroll:before{content:"";width:8px;height:8px;border:solid currentColor;border-width:0 1px 1px 0;transform:translateY(-2px) rotate(45deg)}
#news-earth .ne-scroll:hover{color:#b6eaff}
html[data-news-earth] #fiWorld .wr-node:last-child .wr-visual,
html[data-news-earth] #fiWorld .ne-phone-disc{scale:var(--ne-scale,1)}
html[data-news-earth] #fiWorld .wr-node:last-child .wr-ring{scale:var(--ne-scale,1)}
html[data-news-earth] #fiWorld .fiw-viewport{transition:none;opacity:var(--ne-road,0)!important}
html[data-news-earth="reveal"] #fiWorld .fiw-viewport{opacity:1!important;transition:opacity .75s}
html:not([data-why-road]) #fiWorld [data-strategy="04"] :is(.fiwo-strategy-visual,.fiwo-pill){display:none!important}
/* 2026-12-21: the panel is a grid, and the copy's own grid row made that row (the lower half) its box, so on phones the words sat on the photo.
   grid-area:auto puts the words back on the whole panel, above the round photo. */
html:not([data-why-road]) #fiWorld [data-strategy="04"] .fiwo-strategy-copy{
  grid-area:auto!important;position:absolute!important;left:50%!important;top:auto!important;bottom:calc(50% + 112px)!important;
  width:min(84vw,430px)!important;max-width:none!important;align-items:center!important;
  transform:translateX(-50%)!important;text-align:center!important;padding:0!important;margin:0!important
}
html:not([data-why-road]) #fiWorld [data-strategy="04"] .fiwo-strategy-copy>*{margin:5px auto!important;text-align:center!important;justify-content:center!important}
#fiWorld .ne-phone-disc{
  position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:152px;height:152px;
  border-radius:50%;object-fit:cover;outline:1px dotted #e2f5ff99;outline-offset:20px;box-shadow:0 14px 38px #03172d66;
}
@media(max-height:650px){
 #fiWorld .wr-node:last-child :is(.wr-body-row,.wr-keys-row), #fiWorld [data-strategy="04"] :is(.fiwo-strategy-en,.fiwo-strategy-body){display:none!important}
 #news-earth .ne-open .ne-btn{top:calc(100% + 8px)}
}
@media(max-height:450px){
 #fiWorld .wr-node:last-child .wr-text,#fiWorld [data-strategy="04"] .fiwo-strategy-copy{display:none!important}
 #news-earth .ne-open .ne-btn{top:calc(50% + 45px)}
 #news-earth .ne-en{font-size:36px}#news-earth .ne-cta,#news-earth .ne-zh{margin-top:8px}
}

/* H12: the hand-over between the news words and 05 (see hand12) */
html[data-h12m] #news-earth .ne-l>span{transition:transform .46s cubic-bezier(.5,0,.75,.4) calc(var(--i)*35ms),opacity .36s linear calc(var(--i)*35ms)}
html[data-h12m] #news-earth.is-past .ne-l>span{transform:translate3d(0,-70%,0)}
html[data-h12m] #news-earth.is-past .ne-cta .ne-l>span{transform:translate3d(0,-22px,0)}
html[data-h12m] #news-earth.is-copy .ne-l>span{transform:none;transition:transform 1.1s cubic-bezier(.16,1,.3,1) calc(var(--i)*80ms),opacity .8s ease-out calc(var(--i)*80ms)}
html[data-h12m][data-news-earth="reveal"] #fiWorld[data-h12g] .fiw-viewport{transition:none}
html[data-h12m] #fiWorld[data-h12g] .fiw-global[data-flow-editorial]>:is(h2,p){opacity:0!important;translate:0 24px;transition:opacity .34s linear,translate .46s cubic-bezier(.5,0,.75,.4)!important}
html[data-h12m] #fiWorld[data-h12g="in"] .fiw-global[data-flow-editorial]>:is(h2,p){opacity:1!important;translate:0 0;transition:opacity .9s ease-out var(--h12d,0s),translate 1.1s cubic-bezier(.16,1,.3,1) var(--h12d,0s)!important}
html[data-h12m] #fiWorld[data-h12g] .fiw-global[data-flow-editorial]>.flow-global-title-zh{--h12d:${CL?.live?".22s":".13s"}}
html[data-h12m] #fiWorld[data-h12g] .fiw-global[data-flow-editorial]>.flow-global-description{--h12d:${CL?.live?".4s":".24s"}}
html[data-h12m][data-news-earth] #fiWorld[data-h12g] :is(.fiw-pins,.fiw-chapters){opacity:0!important;transition:opacity .3s linear}
html[data-h12m] #fiWorld[data-h12g="in"] :is(.fiw-pins,.fiw-chapters),html[data-h12m][data-news-earth] #fiWorld[data-h12g="in"] :is(.fiw-pins,.fiw-chapters){opacity:1!important;transition:opacity .8s ease-out .75s}

@media (min-width:761px){#fiWorld .fiw-pins.ne-soft .fiw-pin{transition:opacity .5s}}
@media (prefers-reduced-motion:reduce){#news-earth .ne-l>span,#news-earth.is-copy .ne-l>span{transition-duration:.01s!important;transition-delay:0s!important}}`;
    document.head.append(st);
    root = document.createElement("div");
    root.id = "news-earth";
    root.setAttribute("aria-hidden", "true");
    const line = (inner, i) => `<span class="ne-l" style="--i:${i}"><span>${inner}</span></span>`,
      body = COPY.body.replace(/([^，]+，)(.+)/, '<span class="nw">$1</span><span class="nw">$2</span>');
    copyEl = document.createElement("section");
    copyEl.className = "ne-copy";
    copyEl.setAttribute("aria-label", COPY.zh);
    copyEl.innerHTML =
      `<h2 class="ne-en" lang="en">${line("LATEST NEWS", 0)}</h2>` +
      `<p class="ne-zh" lang="zh-Hant">${line(COPY.zh, 1)}</p>` +
      `<p class="ne-body" lang="zh-Hant">${line(body, 2)}</p>` +
      `<div class="ne-cta">${line(`<a class="ne-btn" href="${COPY.href}" tabindex="-1" data-news-link><i aria-hidden="true"></i>${COPY.btn}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg></a>`, 3)}</div>`;
    btn = copyEl.querySelector(".ne-btn");
    // darkens the globe just behind the words
    scrim = document.createElement("div");
    scrim.className = "ne-scrim";

    openButton=document.createElement("button");
    openButton.className="ne-open";openButton.type="button";openButton.tabIndex=-1;
    openButton.setAttribute("aria-label","開啟最新消息");
    openButton.innerHTML=''; // 2026-12-21: EXPLORE NEWS pill removed; scrolling opens it
    openButton.addEventListener("click",begin);
    scrollButton=document.createElement("button");
    scrollButton.className="ne-scroll";scrollButton.tabIndex=-1;
    scrollButton.type="button";scrollButton.textContent="SCROLL TO DISCOVER";
    scrollButton.setAttribute("aria-label","顯示最新消息");
    scrollButton.addEventListener("click",()=>step(1));
    root.append(scrim,copyEl,openButton,scrollButton);
    fw.after(root);
    borrowType();
    return true;
  }
  function phonePhoto(){
    if(html.hasAttribute('data-why-road'))return;
    const panel=document.querySelector('#fiWorld .fiwo-panel[data-strategy="04"]');
    if(!panel||panel.querySelector('.ne-phone-disc'))return;
    const photo=document.createElement("img");
    photo.alt="";photo.className="ne-phone-disc";
    photo.src="versions/rise-smooth-20261215/prototypes/index1-5/assets/ocean/strategy-derivatives-"+(/* H13 phones: 152 px on a 3x screen */html.hasAttribute("data-phone-pics-on")&&!html.hasAttribute("data-phone-late-off")?800:480)+".webp";
    panel.append(photo);
  }
  let lastYt=null, lastWheel=0, ty=null, keyFocus=false;
  /* H12 (?h12news=0 = as before). No notch is lost any more: the timeline has a damped, signed rate (a further notch makes it faster,
     the other way turns it round from where it is), a notch in its last part is kept for the next step, and a notch that arrives while
     PARTNERSHIP is still gliding into place opens the news as soon as it is there (it used to be swallowed for about a second). */
  let asked=0, landedAt=0;
  const h12=()=>{const m=window.__H12M__;return m&&!reduced&&m.on("news")?m:null},
    // soft start that already moves in the first frames, soft end
    paceEase=t=>{t=clamp(t);return t*t*(3-2*t)+.42*t*(1-t)*(1-t)};
  /* H12, client 12-22 「最新消息的地球到布局…怎麼進退場完美」: news globe <-> 05 is ONE camera move with the two texts handed over inside it.
     The words leave with the first frames, the way the page moves; the globe glides in on a long tail; 05's lines arrive one after the other
     while it is still settling; the city pins come last. The way back is the same film backwards. */
  const ZOOM_H12=2300,
    zoomEase=(()=>{let f=null;return t=>{f=f||window.__H12M__?.ease?.zoom;return f?f(clamp(t)):paceEase(t)}})(),
    heading=()=>!motion?0:Math.sign(motion.to-motion.from)*(motion.pace?motion.pace.dir:1),
    zooming=()=>!!motion&&Math.min(motion.from,motion.to)===2;
  let g12="",g12T=0,road12="";
  function hand12(v){ // "" | "hold" (05's text waits, below) | "in"
    clearTimeout(g12T);
    if(v===g12)return;
    g12=v;const f=document.getElementById("fiWorld");if(!f)return;
    if(v)f.dataset.h12g=v;else delete f.dataset.h12g;
  }
  // the globe turns under its pins: one that comes over the edge of the frame fades, it does not pop
  function softPins(on){
    if(on===pinSoft)return;
    const el=document.querySelector("#fiWorld .fiw-pins");if(!el)return;
    pinSoft=on;el.classList.toggle("ne-soft",on);
  }
  function roadFade(o){
    if(o===road12)return;
    const v=document.querySelector("#fiWorld .fiw-viewport");if(!v)return;
    road12=o;if(o==="")v.style.removeProperty("opacity");else v.style.setProperty("opacity",o,"important");
  }
  function ask(d,fresh,now){
    const dir=Math.sign(d),p=motion.pace,up=motion.to>motion.from?1:-1,same=dir===up*p.dir;
    if(same){
      p.notch(Math.abs(d));
      if(fresh&&p.dir>0&&p.tau>.8)asked=dir;
    }else if(fresh||(motion.turn=(motion.turn||0)+Math.abs(d))>=80){motion.turn=0;asked=0;p.dir=-p.dir;p.boost=1}
  }
  function land(at,w){
    P=at;motion=null;landedAt=performance.now();
    const next=asked;asked=0;
    if(at===2&&w.leg==="sea"&&!CLOUD){goLeg(w,"global");release()}
    if(at===3||at===0){
      const late=at===3&&g12==="in";
      leave();
      if(late){hand12("in");g12T=setTimeout(()=>hand12(""),900)}
      if(next&&at===3)window.__FLOW2_NEXT__?.take?.(100*next);
      return;
    }
    ui();if(next)step(next);
  }
  function ui(){
    if(!root)return;
    const z=h12()&&active&&P>=2,dir=z?heading():0,
         copy=active&&(CLOUD&&P<2?(heading()<0?P>1.9:P>1.12):P>.55)&&(z?(dir>0?P<2.012:dir<0?P<(CL?.deck?2.1:CLOUD?2.2:2.34):P<2.2):P<2.2), // 12-21 「文字同步出現」: the words rise with the globe (was P>1.62)
         hold=active&&P===1&&!motion;
    root.classList.toggle("is-on",ready||active);
    root.classList.toggle("is-ready",ready);
    root.classList.toggle("is-open",hold);
    root.setAttribute("aria-hidden",String(!ready&&!active));
    if(copy&&!root.classList.contains("is-copy"))borrowType();
    if(h12())root.classList.toggle("is-past",active&&P>2); // where the hidden words wait: above once the page has gone on, below before
    root.classList.toggle("is-copy",copy);
    copyEl.setAttribute("aria-hidden",String(!copy));
    btn.tabIndex=copy?0:-1;
    scrollButton.tabIndex=hold?0:-1;
    openButton.tabIndex=ready?0:-1;
    if(H13T){ // H13 read: where the words are and how visible, for the gulls (world-ocean.js): measured while the page rests, not in the move
      if((ready||active)&&(!neBox||neBox.w!==innerWidth||neBox.h!==innerHeight)){const r=copyEl.getBoundingClientRect();r.width>1&&(neBox={w:innerWidth,h:innerHeight,b:[r.left,r.top,r.right,r.bottom,0]})}
      const v=active&&CLOUD?smooth(.7,1.5,P)*(1-smooth(2,2.3,P)):0;neBox&&(neBox.b[4]=v);window.__NEWS_TEXT__=v>.001&&neBox?neBox.b:null;
    }
    scrim.style.opacity=!active?(/* painted once while PARTNERSHIP arrives, then off again: no extra layer at rest */H13S&&CLOUD&&ready&&performance.now()-readyAt<600?".004":"0"):CLOUD?Math.max(H13S&&P<1?.004:0,.62*smooth(.9,1.8,P)*(1-smooth(2,2.3,P))).toFixed(3):(smooth(.5,1.3,P)*(1-smooth(2,2.48,P))).toFixed(3);
    ST.deep=0; // 2026-12-21 client: the news stage keeps 05's own steel-blue sky (was navy: active?clamp(3-P):0)
    if(active){
      if(CL?.live)softPins(P>CL.CUT);
      const state=(CLOUD?P>CL.CUT:z?P>2:P>2.6)?"reveal":"stage"; // 05 copy fades in as the zoom settles (was 2.48)
      if(z)hand12((dir>0?P>(CL?.live&&innerWidth>innerHeight?2.927:CL?.deck?2.86:CLOUD?2.74:2.52):dir<0?P>2.965:P>2.5)?"in":"hold");else if(g12)hand12("");
      if(html.dataset.newsEarth!==state)html.dataset.newsEarth=state;
      if(CLOUD){
        // PARTNERSHIP stays on the water it lies on, and goes as the first clouds come in
        // written on that one layer: a variable on <html> made the browser restyle the whole page in every frame (40 ms, 150+ on a slow computer)
        roadFade(P>CL.CUT?"":(1-smooth(.02,.66,P)).toFixed(3));
      }else if(P<.32 || html.style.getPropertyValue("--ne-road")!=="0.000"){
        html.style.setProperty('--ne-road',(1-smooth(0,.27,P)).toFixed(3));
        html.style.setProperty('--ne-scale',(1+Math.min(.3,P)*4.8).toFixed(3));
      }
    }else{
      delete html.dataset.newsEarth;hand12("");roadFade("");
      html.style.removeProperty('--ne-road');html.style.removeProperty('--ne-scale');
    }
    if(keyFocus&&!motion){
      const target=ready?openButton:hold?scrollButton:copy?btn:null;
      if(target)target.focus({preventScroll:true});
      keyFocus=false;
    }
  }
  function leave(){
    if(!active&&!ready)return;
    if(living=!!CL?.live&&CLOUD&&P===3)near=1;
    motion=null;asked=0;back=false;ready=active=ST.on=false;ty=lastYt=null;
    P=0;release();ui();
  }
  function move(to){
    const w=world();
    if(!w?.riseEnd||motion||P===to)return;
    if(P===2&&to<2&&!(CLOUD&&w.leg==="sea"))goLeg(w,"sea-last");
    if(root.contains(document.activeElement)){
      keyFocus=document.activeElement.matches(":focus-visible");
      document.activeElement.blur();
    }
    ready=false;active=ST.on=true;
    motion={from:P,to,start:performance.now(),duration:reduced?100:P===0&&to===2?OPEN_MS:P===2&&to===0?CLOSE_MS:Math.max(P,to)===3?ZOOM_MS:1460};
    const m=h12();if(m){motion.pace=m.pacer();motion.last=0;motion.duration=P===0&&to===2?(CLOUD?2900:2500):Math.min(P,to)===2?(CLOUD?2700:ZOOM_H12):CLOUD?2200:motion.duration}
    ui();kick();
  }
  function begin(){
    if(!ready||active)return;
    world()?.riseEnd?.loadEarth?.();
    move(2);
  }
  function step(dir){
    if(active&&motion?.pace){ask(100*dir,true);return}
    if(!active||motion)return;
    let to=clamp(P+Math.sign(dir),0,3);
    if(to===1)to=dir>0?2:0; // no stop on the open ocean
    move(to);
  }
  function show(){
    const w=world();
    if(!w?.riseEnd||!build())return false;
    w.riseEnd.loadEarth?.();release();
    motion=null;ready=false;active=ST.on=true;P=2;ui();
    goLeg(w,CLOUD?"sea-last":"global");kick();return true;
  }
  function backToNews(w){
    if(!build())return;
    // H13 up (?h13up=0), client 12-22 「這裡往上會跳一下」: scrolled up from the principles, the page was put on the globe's stop in one frame
    // although it was still gliding there. Now it glides on (the globe's pose is read live), and the clouds start when it is nearly there.
    if(H13U){
      const tg=w.targetOf("global");
      w.scrollTo(tg);
      if(w.y-tg>innerHeight*UPNEAR){back=true;return}
      back=false;P=3;move(2);return;
    }
    P=3;goLeg(w,"global");move(2);
  }
  // 2026-12-21 「轉場到地球那個轉場畫面會跳一下」: a leg swap hides the world canvas until the world's next draw,
  // so one frame showed the grey page under it. The canvas still holds the same picture: keep it shown.
  function goLeg(w,name){
    // H13 phones (?phoneLate=0 = before): the switch takes body.is-world away until the next frame, and with it the dark foot of the screen:
    // the lower 110 px flashed light for a frame or two in the middle of the clouds, both ways. The two classes stay on over the switch.
    const b=document.body.classList,held=html.hasAttribute("data-phone-pics-on")&&!html.hasAttribute("data-phone-late-off")?["is-world","is-world-dark"].filter(k=>b.contains(k)):[];
    w.riseEnd.go(name,true);
    if(held.length)b.add(...held);
    const c=document.querySelector("#fiWorld .fiw-canvas");
    if(c&&c.style.visibility==="hidden")c.style.visibility="";
    // H13 flash (?h13flash=0): entering the sea leg also set the canvas to opacity 0 until its next draw: on the way back from the globe
    // two dark frames flashed in the middle of the clouds. The picture on the canvas is still the full cloud: keep it.
    if(H13F&&c&&c.style.opacity==="0")c.style.opacity="";
  }
  // clouds: the sea's leg below them, the globe's above; the change is made while they fill the frame
  function legFor(w){
    const sky=P>CL.CUT;
    if((w.leg==="sky")!==sky)goLeg(w,sky?"global":"sea-last");
  }
  function kick(){if(!frame)frame=requestAnimationFrame(tick)}
  function tick(now){
    frame=0;
    const w=world(),busy=window.__RISE_NAV__?.state?.busy;
    if(html.dataset.flow2After!=="in"&&!busy){leave();living=false;return}
    kick();
    if(!w?.open||!w.riseEnd){if(!busy){leave();living=false}return}
    if(!root&&!build())return;
    if(active){
      if(!motion)return;
      const {from,to,start,duration,pace}=motion;
      if(pace){
        const e=pace.step(motion.last?(now-motion.last)/1e3:1/60,duration/1e3);motion.last=now;
        if(e>=1){land(to,w);return}
        if(e<=0&&pace.dir<0){land(from,w);return}
        P=mix(from,to,(zooming()?zoomEase:paceEase)(e));if(CLOUD)legFor(w);ui();return;
      }
      const t=clamp((now-start)/duration);
      P=mix(from,to,smooth(0,1,t));if(CLOUD&&t<1)legFor(w);
      if(t===1){
        P=to;motion=null;
        if(CLOUD)legFor(w);
        else if(to===2&&w.leg==="sea"){goLeg(w,"global");release()}
        if(to===3||to===0){leave();return}
      }
      ui();return;
    }
    const sea=w.leg==="sea";
    if(sea&&!preloaded&&w.yt>w.seaMax-3*innerHeight){
      w.riseEnd.loadEarth?.();preloaded=true;ST.warmClouds();
    }
    if(sea&&!html.hasAttribute('data-why-road')&&w.yt>w.seaMax-2*innerHeight)phonePhoto();
    const canOpen=!busy&&sea&&w.yt>=w.seaMax-.5&&Math.abs(w.y-w.seaMax)<(h12()?14:2);
    if(canOpen!==ready){ready=canOpen;if(ready){readyAt=performance.now();H13S&&CLOUD&&setTimeout(ui,700);CLOUD?ST.warmClouds():ST.warm()}ui();if(ready&&asked>0&&h12()){asked=0;begin()}}
    if(asked&&!active&&(!sea||w.yt<w.seaMax-.5))asked=0;
    if(w.leg==="sky"&&!busy){
      const tg=w.targetOf?.("global");
      if(back){if(w.yt>tg+2)back=false;else if(w.y-tg<=innerHeight*UPNEAR)backToNews(w)}
      else if(lastYt!=null&&w.yt<lastYt-.5&&w.yt<tg-30&&w.y>tg-innerHeight)backToNews(w);
    }
    lastYt=w.leg==="sky"?w.yt:null;
    if(CL?.live&&CLOUD&&!active){
      const sky=w.leg==="sky";
      near=sky?1-smooth(.02,.5,(w.y-w.targetOf("global"))/innerHeight):0;
      if(near>0&&!living)CL.below(0);
      living=near>0||sky&&living&&!CL.calm;softPins(near>.98);
    }
  }
  new MutationObserver(kick).observe(html,{attributes:true,attributeFilter:["data-flow2-after"]});
  if(H14N){let at=performance.now();addEventListener("wheel",()=>{at=performance.now()},{passive:true,capture:true});
    const iv=setInterval(()=>{if(root){clearInterval(iv);return}if(window.__FLOW2_NEXT__?.state?.stage!=="ready"||performance.now()-at<500||(html.dataset.flow2After||"off")!=="off")return;clearInterval(iv);(window.requestIdleCallback||setTimeout)(()=>{root||build()},{timeout:1500})},400)}

  function wheel(e){
    if(e.ctrlKey||e.__ne||!e.deltaY)return false;
    e.__ne=1;
    const d=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1);
    const now=performance.now(),fresh=now-lastWheel>145;
    if(!active){
      const w=world();
      if(html.dataset.flow2After!=="in"||!w?.open||!w.riseEnd||window.__RISE_NAV__?.state?.busy)return false;
      if(d<0&&w.leg==="sky"&&w.yt<=w.targetOf("global")+Math.abs(d)+2&&w.y>=w.targetOf("global")-innerHeight)backToNews(w);
      else if(d>0&&w.leg==="sea"&&w.yt>=w.seaMax-.5){if(ready&&(fresh||now-readyAt>READY_HOLD))begin();else if(h12()&&fresh&&!ready)asked=1}
      else return false;
    }else if(motion?.pace)ask(d,fresh,now);
    else if(fresh||(h12()&&Math.abs(d)>=40&&now-landedAt>READY_HOLD))step(d);
    lastWheel=now;
    e.preventDefault();e.stopImmediatePropagation();return true;
  }
  addEventListener("wheel",wheel,{capture:true,passive:false});
  addEventListener("touchstart",e=>{
    // 12-23 phones: a swipe while the clouds or the globe still move was thrown away; now it does what a wheel notch does (quicker, the next stop, or back)
    ty=(active&&(!motion||motion.pace))||(ready&&!active)?e.touches[0]?.clientY:null;
  },{capture:true,passive:true});
  addEventListener("touchmove",e=>{
    if(!active){
      if(!ready||ty==null||!e.touches.length)return;
      const d=ty-e.touches[0].clientY;
      if(d>22){ty=null;if(e.cancelable)e.preventDefault();e.stopImmediatePropagation();begin()}
      return;
    }
    if(e.cancelable)e.preventDefault();
    e.stopImmediatePropagation();
    if(ty==null||!e.touches.length)return;
    const d=ty-e.touches[0].clientY;
    if(Math.abs(d)>22){ty=null;step(d)}
  },{capture:true,passive:false});
  addEventListener("keydown",e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.target.closest?.('input,textarea,select,[contenteditable]'))return;
    if(ready&&e.key==="Enter"&&!e.target.closest?.("button,a")){e.preventDefault();begin();return}
    if(e.key===" "&&e.target.closest?.("a,button"))return;
    const dir=["ArrowDown","PageDown"," "].includes(e.key)?1:["ArrowUp","PageUp","Escape"].includes(e.key)?-1:0;
    if(!active){
      if(ready&&dir>0){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)begin()}
      return;
    }
    if(!dir)return;
    e.preventDefault();e.stopImmediatePropagation();
    if(!e.repeat)step(dir);
  },true);
  window.__NEWS_EARTH__={
    wheel,show,leave,forward:()=>step(1),back:()=>step(-1),
    section:()=>!active?null:P<1.2?2:P<2.48?3:4,
    hold(v){const w=world();if(!w?.riseEnd||!build())return false;w.riseEnd.loadEarth?.();motion=null;ready=false;active=ST.on=true;P=clamp(v,0,3);if(CLOUD)legFor(w);ui();kick();return true}, // tests: stand at one point of the film
    get mode(){return active?"run":ready?"ready":"idle"},
    get state(){return {active,ready,P,locked:!!motion}}
  };
  kick();
})();

