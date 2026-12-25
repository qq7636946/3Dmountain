/* 山谷地圖・地形、水、樹（2026-12-24）
   一片深色的立體地圖：烘好光影的兩張圖貼在依高低疏密的三角形上，水在同一個著色器裡畫，九萬棵小樹用很少的面。
   createRelief({THREE, renderer, scene}) → {group, ground, uniforms, update(dt,{camera}), setTier(n), stats, ready, dispose}
   先拿到整片地就回傳（ready 是中間那張細圖也放好的時候）；檔案由 relief/worker.js 在背景解開，一條一條交給顯示卡。
   河光：river-light.js 有的話用它的 RIVER_GLSL 和 riverUniforms，沒有就當作零。 */
const LEVEL = .105, C = [.7885, -.6334], RIGHT = [.77784, .62847], FAR = [.62847, -.77784], WIN = [14.4, 9];
const TILE = 26 / 6;                                                   /* 樹分成幾塊：一塊 4.33 單位 */
const NO_RIVER = 'uniform vec3 uGlowLand,uGlowWater;float riverLight(vec2 xz){return 0.;}';

/* 遠處和地的邊緣都淡進黑暗：離邊緣近、或看得太平（快到地平線）時。dusk(p) 0 看得到 … 1 全黑；河光也可以用同一段（uDark、uEdge 在 relief.uniforms 裡）*/
export const FADE_GLSL = `uniform vec3 uDark;uniform vec4 uEdge;
float dusk(vec3 p){vec2 a=min(p.xz-vec2(-11.,-16.),vec2(15.,10.)-p.xz);float m=min(a.x,a.y)-.35*exp(-abs(a.x-a.y)*1.2);
  float g=(cameraPosition.y-${LEVEL})/max(.01,distance(cameraPosition.xz,p.xz));
  return max(1.-smoothstep(uEdge.x,uEdge.y,m),1.-smoothstep(uEdge.z,uEdge.w,g));}`;

const LAND_VS = `attribute vec4 aP;uniform vec4 uGrid;varying vec3 vP;varying vec2 vN;varying float vDusk;${FADE_GLSL}
void main(){vec4 q=floor(aP*65535.+.5);vP=vec3(uGrid.x+(q.x+.5)*uGrid.z,${LEVEL}+q.y*uGrid.w,uGrid.y+(q.z+.5)*uGrid.z);
  float n=floor(q.w/256.);vN=(vec2(n,q.w-n*256.)-128.)/127.;vDusk=dusk(vP);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`;

const LAND_FS = river => `varying vec3 vP;varying vec2 vN;varying float vDusk;
uniform sampler2D tWhole,tCentre,tShore,tMask,tDetail;uniform float uCentre,uTime,uGain,uFine,uSharp;uniform vec3 uDark,uDeep,uShallow,uSky;uniform vec4 uCut;
${river}
float shoreAt(vec2 u){float e=(texture2D(tShore,u).r*255.-128.)/127.;return .16*e/max(.05,1.25-abs(e));}
void main(){
  if(vDusk>.996){gl_FragColor=vec4(uDark,1.);return;}
  vec2 p=vP.xz,u=(p-vec2(-11.,-16.))/26.,q=p-vec2(${C[0]},${C[1]}),w=vec2(dot(q,vec2(${RIGHT[0]},${RIGHT[1]})),dot(q,vec2(${FAR[0]},${FAR[1]})));
  vec2 uc=vec2(.5+w.x/${WIN[0].toFixed(1)},.5-w.y/${WIN[1].toFixed(1)}),in2=vec2(${(WIN[0] / 2).toFixed(2)},${(WIN[1] / 2).toFixed(2)})-abs(w);
  vec2 gx=dFdx(p),gy=dFdy(p);float px=max(length(gx),length(gy)),pn=sqrt(length(gx)*length(gy));   /* 一個像素多寬（單位）*/
  float k=smoothstep(0.,.35,min(in2.x,in2.y))*uCentre;
  vec3 c=vec3(0.);if(k<1.)c=textureGrad(tWhole,u,gx/26.,gy/26.).rgb;
  if(k>0.){vec2 a=vec2(dot(gx,vec2(${RIGHT[0]},${RIGHT[1]}))/${WIN[0].toFixed(1)},-dot(gx,vec2(${FAR[0]},${FAR[1]}))/${WIN[1].toFixed(1)}),b=vec2(dot(gy,vec2(${RIGHT[0]},${RIGHT[1]}))/${WIN[0].toFixed(1)},-dot(gy,vec2(${FAR[0]},${FAR[1]}))/${WIN[1].toFixed(1)});
    vec3 fine=textureGrad(tCentre,uc,a*uCut.x,b*uCut.x).rgb,soft=textureGrad(tCentre,uc,a*uCut.x*3.6,b*uCut.x*3.6).rgb;
    c=mix(c,clamp(fine+(fine-soft)*uSharp,fine*.55,fine*1.7),k);}                               /* 一點點銳化：細線和石頭的紋路更清楚 */
  float sd=shoreAt(u),aa=max(px*.75,.0012),water=smoothstep(aa,-aa,sd);vec3 mk=texture2D(tMask,u).rgb;
  /* 靠近才有的細節：草地一層，岩石沿著坡往下走 */
  float out1=1.-k,near=uFine*mix(smoothstep(.0062,.0030,pn),smoothstep(.0125,.0060,pn)*1.7,out1);   /* 細圖以外的地方原圖比較粗，多靠細節 */
  if(near>0.&&water<1.){
    float rock=smoothstep(.30,.75,mk.r);vec2 r1=mat2(.829,.559,-.559,.829)*p;
    float g=textureGrad(tDetail,r1/.93,mat2(.829,.559,-.559,.829)*gx/.93,mat2(.829,.559,-.559,.829)*gy/.93).g-.5;
    g+=.75*(textureGrad(tDetail,vec2(p.y,-p.x)/.41+.31,vec2(gx.y,-gx.x)/.41,vec2(gy.y,-gy.x)/.41).g-.5);
    vec2 s=abs(vN);float b=smoothstep(-.12,.12,s.x-s.y);vec2 e=vec2(mix(p.x,p.y,b)/.74,vP.y/1.15);
    float d=texture2D(tDetail,e).b-.5+.55*(textureGrad(tDetail,p/.61,gx/.61,gy/.61).r-.5);
    c*=1.+near*mix(g*uCut.y,d*uCut.z*(1.+.9*out1),rock);}
  c*=1.-uCut.w*smoothstep(.35,.8,mk.g)*(1.-water);                                                 /* 樹林底下暗一點 */
  float rl=riverLight(p);
  c+=(c*2.4+vec3(.010,.016,.018))*uGlowLand*rl*(1.-water);
  if(water>0.){
    float d=max(-sd,0.),sun=mk.b;vec3 V=normalize(cameraPosition-vP);vec2 look=-normalize(V.xz+1e-5);
    const vec2 H=vec2(.0011,0.);vec2 g=vec2(shoreAt(u+H.xy)-shoreAt(u-H.xy),shoreAt(u+H.yx)-shoreAt(u-H.yx));g/=max(length(g),1e-5);
    float ahead=dot(g,look),wall=smoothstep(-.10,.75,ahead);                                      /* 對面的岸在前方：水裡是岸的倒影；靠自己這邊的岸：淺水 */
    vec2 f=(texture2D(tShore,u).gb-.506)*2.;float fl=length(f);
    /* 水流：同一張細紋沿著流向讀四次（兩個相位接力），只剩很淡的明暗 */
    float t=uTime*.05,h1=fract(t),h2=fract(t+.5),m=abs(h1*2.-1.);vec2 o=f*.60,l=fl>.02?f/fl*.055:vec2(.03,.01);
    float n1=textureGrad(tDetail,(p-o*(h1-.5)-l)/.47,gx/.47,gy/.47).g+textureGrad(tDetail,(p-o*(h1-.5)+l)/.47,gx/.47,gy/.47).g;
    float n2=textureGrad(tDetail,(p-o*(h2-.5)-l+.37)/.47,gx/.47,gy/.47).g+textureGrad(tDetail,(p-o*(h2-.5)+l+.37)/.47,gx/.47,gy/.47).g;
    float n=(mix(n1,n2,m)-1.)*smoothstep(.0125,.004,pn),slow=texture2D(tDetail,p/3.7+vec2(uTime*.0015,0.)).r-.5;
    float shelf=exp(-d/(.017+.020*(slow+.5)))*(1.-.80*wall)*(.62+1.1*slow);                       /* 淺灘：寬窄不一，陡的岸邊沒有 */
    vec3 a=mix(uDeep*1.25,uDeep,1.-exp(-d*9.))*(1.+.5*slow)+uShallow*shelf;a*=(.50+.50*sun)*(1.+n*(.30+.75*fl));
    float reach=d/max(ahead,.22);                                                                  /* 倒影：把岸照著水面翻過來，越往外越淡 */
    vec2 mp=p+look*reach*2.1+f*n*.02;vec3 bank=texture2D(tWhole,(mp-vec2(-11.,-16.))/26.).rgb;
    float fr=.03+.60*pow(1.-max(V.y,0.),4.);vec3 sky=uSky*(.75+.25*sun)*(1.+n*1.1+.35*slow);
    a=mix(a,mix(sky,bank*.85,wall*exp(-reach/.11)),fr)*(1.-.42*wall*exp(-reach/.045));
    a+=uGlowWater*rl;c=mix(c,a,water);}
  gl_FragColor=vec4(mix(c*uGain,uDark,vDusk),1.);}`;

/* 樹：遠看一筆是一個樹冠；靠近時一筆變成三個小樹冠（多的兩個慢慢長出來，樹冠本身縮回原來大小），樹林才會密。
   樹冠：下圈（黑）、最寬的一圈、尖端。每一棵的寬、高、角度、顏色都不同，邊緣一角一角不規則 */
const TREE_VS = river => `attribute vec4 aV,aP,aC,aD,aE;
uniform vec4 uGrid,uBand,uLod,uCrown;uniform vec3 uSize,uTreeA,uTreeB,uSun;uniform float uGain,uK;varying vec3 vC;varying vec4 vW;${FADE_GLSL}
${river}
float h1(float a){return fract(sin(a*91.17+3.1)*437.585);}
void main(){
  float w=floor(aP.w*65535.+.5),big=floor(w/256.)/255.,r=(w-floor(w/256.)*256.)/255.,kid=aV.w;
  vec3 o=vec3(-11.+aP.x*26.,${LEVEL}+aP.y*2.,-16.+aP.z*26.);vec4 c0=projectionMatrix*viewMatrix*vec4(o,1.);
  float ppu=uK/max(c0.w,.1),s=mix(uSize.x,uSize.y,big),band=abs(c0.y/max(c0.w,.1)-uBand.x),wood=aD.w;
  float want=mix(1.,uBand.w,smoothstep(uBand.y,uBand.z,band))*mix(.35,1.,smoothstep(1.2,3.6,ppu*s))*uSize.z;
  float keep=smoothstep(0.,.12,want*1.12-aD.z),m=smoothstep(uLod.x,uLod.y,ppu)*(1.-smoothstep(uBand.z-.22,uBand.z,band)),dense=smoothstep(.25,.65,wood);
  float q0=kid<.5?1.:m*dense;s*=keep*q0*(.80+.20*dense)*(1.+(uCrown.z-1.)*(1.-m)*dense+.22*(1.-want));
  if(s<=.0004){gl_Position=vec4(0.,0.,-9.,1.);vC=vec3(0.);vW=vec4(0.);return;}
  float id=r*7.+kid*2.3+aE.z*3.,a=h1(id)*6.2832,ca=cos(a),sa=sin(a),slim=.80+.42*h1(id+1.7),fat=pow(h1(id+4.1),2.2)*(.25+.75*dense),tall=uCrown.y*(.80+.55*h1(id+2.9))*(1.-.30*fat);
  if(kid>.5){float t=(aE.w*.5+.5)*6.2832+kid*2.35;vec2 d=vec2(cos(t),sin(t))*mix(uSize.x,uSize.y,big)*(.95+.35*h1(id+5.3));o.xz+=d;o.y+=dot(d,aE.xy*2.016);s*=.70+.32*h1(id+6.1);}
  /* 一圈的高低和寬：y 0 地面、1 最寬、2 尖端 */
  float top=step(1.5,aV.z),mid=step(.5,aV.z)-top,jag=.66+.68*h1(aV.x*3.1+aV.y*7.7+id);
  float y=mid*(mix(.21,.42,fat)+.20*(h1(aV.x*9.1+aV.y*4.3+id)-.5))+top,rad=((1.-mid-top)*.60+mid)*uCrown.x*slim*jag*(1.+.25*fat);
  vec3 q=vec3((aV.x*ca-aV.y*sa)*rad,y*tall,(aV.x*sa+aV.y*ca)*rad),p=o+q*s;p.y-=s*.08;
  vec3 n=normalize(vec3(aV.x*ca-aV.y*sa,.30+.9*top,aV.x*sa+aV.y*ca)*vec3(1.-top,1.,1.-top)+vec3(0.,.001,0.));
  float sun=aC.a,lit=max(dot(n,uSun)*.80+.20,0.);
  vec3 g=aC.rgb*aC.rgb;float gl=dot(g,vec3(.3,.59,.11)),v=h1(id+8.7);
  vec3 base=mix(uTreeA,uTreeB,v*v*.80+.20*fat);base=mix(base,base*(g/max(gl,.004)),.30)*(.70+3.*min(gl,.14))*(.62+.38*dense);
  float y1=y,open=mix(mix(.30,.03,dense),1.,smoothstep(.0,1.,y1));              /* 樹林裡面腳下是黑的 */
  vec3 c=base*open*(vec3(1.06,1.,.88)*uCrown.w*lit*lit*sun+vec3(.46,.66,.78)*.62*(.25+.75*y1));
  float rl=riverLight(o.xz);vec2 to=(aD.xy*255.-128.)/127.;
  c*=mix(1.,.55+.95*h1(aV.x*5.7+aV.y*3.3+id*1.9+top*4.),.35+.65*m);                              /* 每個角深淺不一：像一叢一叢的葉，不是光滑的錐 */
  c+=(c*2.4+vec3(.010,.016,.018)*y1)*uGlowLand*rl*(.35+1.1*max(dot(n.xz,to),0.));
  float gone=dusk(o);vC=mix(c*uGain,uDark,gone);vW=vec4((p-o)*60.,m*(1.-gone));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
/* 靠近時每一個小面有自己的明暗，邊緣就俐落；遠看只用角上的顏色 */
const TREE_FS = `varying vec3 vC;varying vec4 vW;uniform vec3 uSun;void main(){vec3 c=vC;if(vW.w>.01){vec3 n=cross(dFdx(vW.xyz),dFdy(vW.xyz));n*=(gl_FrontFacing?1.:-1.)/max(length(n),1e-6);n.y=abs(n.y);
  float f=dot(n,uSun);c*=mix(1.,.52+1.25*smoothstep(-.35,.95,f),vW.w);}gl_FragColor=vec4(c,1.);}`;

export async function createRelief({ THREE, renderer, scene, base, tier, river, bust = '', onStep = () => {} } = {}) {
  const T0 = performance.now(), here = new URL(base || './relief/', base ? location.href : import.meta.url).href, gl = renderer.getContext(), V = THREE.Vector3;
  const small = matchMedia('(pointer: coarse)').matches || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 8192 || (navigator.deviceMemory || 8) < 4;
  let level = tier ?? (small ? 0 : 2);
  river ??= await import('./river-light.js').then(m => ({ glsl: m.RIVER_GLSL, uniforms: m.riverUniforms })).catch(() => null);
  const RL = river?.glsl ? river.glsl : NO_RIVER, RU = river?.uniforms || { uGlowLand: { value: new THREE.Color(0, 0, 0) }, uGlowWater: { value: new THREE.Color(0, 0, 0) } };

  const group = new THREE.Group(); group.name = '地形'; scene?.add(group);
  const lin = (r, g, b) => new THREE.Color().setRGB(r, g, b);
  const blank = new THREE.DataTexture(new Uint8Array([20, 28, 26, 255]), 1, 1); blank.needsUpdate = true;
  const shared = { uDark: { value: new THREE.Color('#08131a') }, uEdge: { value: new THREE.Vector4(.25, 2.5, .075, .165) }, uGrid: { value: new THREE.Vector4(-11, -16, 26 / 2049, .0004) }, uGain: { value: 1 }, uTime: { value: 0 }, ...RU };
  const U = { ...shared, tWhole: { value: blank }, tCentre: { value: blank }, tShore: { value: blank }, tMask: { value: blank }, tDetail: { value: blank }, uCentre: { value: 0 }, uFine: { value: 1 }, uSharp: { value: .40 },
    uCut: { value: new THREE.Vector4(.60, .46, .42, .30) },                /* 細圖的清晰度（小於一更銳）、草的細節、岩的細節、樹林底下壓暗多少 */
    uDeep: { value: lin(.0026, .0078, .0122) }, uShallow: { value: lin(.0095, .0250, .0275) }, uSky: { value: lin(.026, .044, .058) } };
  const TU = { ...shared, uBand: { value: new THREE.Vector4(0, .62, 1.05, .60) }, uLod: { value: new THREE.Vector4(195, 320, 0, 0) }, uCrown: { value: new THREE.Vector4(.47, 1.62, 1.34, 4.2) }, uK: { value: 2600 }, uSize: { value: new V(.032, .074, 1) },
    uTreeA: { value: lin(.0130, .0215, .0165) }, uTreeB: { value: lin(.0420, .0580, .0370) }, uSun: { value: new V(-.36, .52, -.78).normalize() } };
  const landMat = new THREE.ShaderMaterial({ name: 'Relief land', uniforms: U, vertexShader: LAND_VS, fragmentShader: LAND_FS(RL) }), treeMat = new THREE.ShaderMaterial({ name: 'Relief trees', uniforms: TU, vertexShader: TREE_VS(RL), fragmentShader: TREE_FS, side: THREE.DoubleSide });

  /* ---------- 圖：先配置好大小，再一條一條放 ---------- */
  const made = [], slot = { colour: ['tWhole', 1, 8], centre: ['tCentre', 1, 8], shore: ['tShore', 0, 1], mask: ['tMask', 0, 2], detail: ['tDetail', 0, 4, 1] }, live = {}; let most = 0;     /* most：斜看時最多取幾個樣（顯示卡有空時才問，見下面的 idle）*/
  function open(name, w, h) {
    const [key, srgb, aniso, wrap] = slot[name], t = new THREE.Texture(), id = gl.createTexture(), S = renderer.state; t.name = name; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    S.activeTexture(gl.TEXTURE0); S.bindTexture(gl.TEXTURE_2D, id); gl.texStorage2D(gl.TEXTURE_2D, name === 'shore' ? 1 : Math.floor(Math.log2(Math.max(w, h))) + 1, srgb ? gl.SRGB8_ALPHA8 : gl.RGBA8, w, h);
    const set = (a, b) => gl.texParameteri(gl.TEXTURE_2D, a, b), e = wrap ? gl.REPEAT : gl.CLAMP_TO_EDGE; set(gl.TEXTURE_WRAP_S, e); set(gl.TEXTURE_WRAP_T, e); set(gl.TEXTURE_MAG_FILTER, gl.LINEAR); set(gl.TEXTURE_MIN_FILTER, name === 'shore' ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR);
    if (aniso > 1 && most > 1) gl.texParameterf(gl.TEXTURE_2D, 0x84FE, Math.min(aniso, most));
    const P = renderer.properties.get(t); P.__webglTexture = id; P.__webglInit = true; live[name] = { t, id, key, w, h }; made.push(id);
  }
  function strip({ name, y, im, last }) {
    const L = live[name], S = renderer.state; S.activeTexture(gl.TEXTURE0); S.bindTexture(gl.TEXTURE_2D, L.id);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, gl.RGBA, gl.UNSIGNED_BYTE, im); im.close();
    if (last) { if (name !== 'shore') gl.generateMipmap(gl.TEXTURE_2D); U[L.key].value = L.t; }
  }

  /* ---------- 地：一塊一個 ---------- */
  const lands = [], woods = [], stats = { triangles: 0, corners: 0, trees: 0, draws: 0, log: null, tier: level, long: 0 }; let H = null, M = 0; const tex = { value: null };
  function addLand(d) {
    U.uGrid.value.set(d.x0, d.z0, d.size / d.N, d.Q);
    for (const t of d.tiles) { const g = new THREE.BufferGeometry(); g.setAttribute('aP', new THREE.BufferAttribute(t.pos, 4, true)); g.setIndex(new THREE.BufferAttribute(t.index, 1)); g.boundingSphere = sphere(t.box, .02);
      const m = new THREE.Mesh(g, landMat); m.name = '地'; m.renderOrder = 1; m.matrixAutoUpdate = false; group.add(m); lands.push(m); }
    const h = tex.value = new THREE.DataTexture(d.half, d.M, d.M, THREE.RedFormat, THREE.HalfFloatType); h.minFilter = h.magFilter = THREE.LinearFilter; h.unpackAlignment = 2; h.needsUpdate = true; M = d.M; stats.triangles = d.triangles; stats.corners = d.corners;
  }
  const sphere = (b, more) => { const c = new V((b[0] + b[3]) / 2, LEVEL + (b[1] + b[4]) / 2, (b[2] + b[5]) / 2); return new THREE.Sphere(c, Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) / 2 + more); };

  /* ---------- 樹 ---------- */
  function shape(sides, kids) {                                          /* aV：方向 x、z，第幾圈（0 下、1 寬、2 尖），第幾個樹冠 */
    const v = [], ix = []; for (let k = 0; k < kids; k++) { const o = v.length / 4;
      for (let ring = 0; ring < 2; ring++) for (let i = 0; i < sides; i++) { const t = (i + ring * .5) / sides * Math.PI * 2; v.push(Math.cos(t), Math.sin(t), ring, k); } v.push(0, 0, 2, k);
      for (let i = 0; i < sides; i++) { const j = (i + 1) % sides; ix.push(o + i, o + sides + i, o + j, o + j, o + sides + i, o + sides + j, o + sides + i, o + sides * 2, o + sides + j); } }
    return { v: new THREE.Float32BufferAttribute(v, 4), ix: new THREE.Uint16BufferAttribute(ix, 1) };
  }
  const farShape = shape(5, 1), nearShape = shape(5, 3);                       /* 邊數一樣：換手時長得一模一樣 */
  function addTrees(d) {
    TU.uSize.value.x = d.s0; TU.uSize.value.y = d.s1; stats.trees = d.n; H = d.H;
    for (const t of d.tiles) { const P = new THREE.InstancedBufferAttribute(t.p, 4, true), Cc = new THREE.InstancedBufferAttribute(t.c, 4, true), D = new THREE.InstancedBufferAttribute(t.e, 4, true), E = new THREE.InstancedBufferAttribute(t.f, 4, true), s = sphere(t.box, .08);
      const mk = S => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('aV', S.v); g.setIndex(S.ix); g.setAttribute('aP', P); g.setAttribute('aC', Cc); g.setAttribute('aD', D); g.setAttribute('aE', E); g.instanceCount = t.n; g.boundingSphere = s; const m = new THREE.Mesh(g, treeMat); m.name = '樹'; m.matrixAutoUpdate = false; group.add(m); return m; };
      woods.push({ far: mk(farShape), near: mk(nearShape), n: t.n, box: t.box, mid: s.center, r: s.radius }); }
  }

  /* ---------- 每一格：每塊樹用哪一種、畫幾棵（一棵一棵慢慢縮小，不會跳）---------- */
  const PV = new THREE.Matrix4(), Q4 = new THREE.Vector4(), eye = new V(), dpr = new THREE.Vector2(); let fade = 0, ended = false; const TIERS = [.5, .8, 1];
  function update(dt = 0, { camera } = {}) {
    U.uTime.value = (U.uTime.value + dt) % 3600; if (ended && fade < 1) { fade = Math.min(1, fade + Math.max(dt, .001) / .6); U.uCentre.value = fade * fade * (3 - 2 * fade); }
    if (!camera) return; camera.updateMatrixWorld(); PV.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); eye.setFromMatrixPosition(camera.matrixWorld);
    const K = camera.projectionMatrix.elements[5] * renderer.getDrawingBufferSize(dpr).y / 2,                     /* 照畫布大小，不照移動時縮小的解析度：樹才不會一停一動就變 */
       B = TU.uBand.value, thin = TU.uSize.value.z = TIERS[level]; TU.uK.value = K;
    for (const w of woods) { const b = w.box; let lo = 1e9, hi = -1e9, back = false;
      for (let i = 0; i < 8; i++) { Q4.set(b[i & 1 ? 3 : 0], LEVEL + b[i & 2 ? 4 : 1], b[i & 4 ? 5 : 2], 1).applyMatrix4(PV); if (Q4.w < .2) { back = true; continue; } const y = Q4.y / Q4.w; lo = Math.min(lo, y); hi = Math.max(hi, y); }
      const d = Math.max(.3, eye.distanceTo(w.mid) - w.r), band = back ? 0 : lo > B.x ? lo - B.x : hi < B.x ? B.x - hi : 0, t = Math.min(1, Math.max(0, (band - B.y) / (B.z - B.y))), want = (1 + (B.w - 1) * t * t * (3 - 2 * t)) * thin, n = Math.min(w.n, Math.ceil(w.n * want * 1.12) + 1), near = level > 0 && K / d > TU.uLod.value.x && band < B.z;
      w.near.visible = near; w.far.visible = !near; (near ? w.near : w.far).geometry.instanceCount = n; }
  }
  function setTier(n) { level = stats.tier = Math.min(2, Math.max(0, n | 0)); U.uFine.value = level > 0 ? 1 : .6; TU.uLod.value.set(level > 0 ? 195 : 1e5, level > 0 ? 320 : 2e5, 0, 0); }    /* 最省的一級：一直用遠的樣子 */
  setTier(level);

  /* ---------- 載入 ---------- */
  const worker = new Worker(new URL('worker.js' + bust, here)); let okBase, noBase, okAll; const baseReady = new Promise((a, b) => { okBase = a; noBase = b; }), ready = new Promise(a => (okAll = a)); let playing = false;
  const next = () => worker.postMessage({ type: 'next' });
  /* 等顯示卡真的把手上的事做完，才送下一條、才問它問題：第一次來的人，這時它正忙著編譯著色器，硬塞的話整頁會停下來等（量到 234 毫秒）*/
  const idle = then => { const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), t = performance.now(); gl.flush(); if (!s) return then(); const look = () => { if (gl.getSyncParameter(s, gl.SYNC_STATUS) !== gl.SIGNALED && performance.now() - t < 4000) return void setTimeout(look, 3); gl.deleteSync(s); then(); }; setTimeout(look, 0); };
  const calm = () => idle(() => { most ||= renderer.capabilities.getMaxAnisotropy() || 1; let done = false; const f = () => { if (!done) { done = true; next(); } }; if (playing) { requestAnimationFrame(f); setTimeout(f, 60); } else f(); });
  worker.onerror = e => { noBase(new Error(e.message || 'worker')); okAll(); };
  worker.onmessage = ({ data }) => { const a = performance.now();
    switch (data.type) {
      case 'land': addLand(data); onStep(.4); break; case 'trees': addTrees(data); onStep(.6); break;
      case 'open': open(data.name, data.w, data.h); break; case 'strip': strip(data); calm(); break;
      case 'base': stats.log = data.log; onStep(.9); okBase(); break;
      case 'end': ended = data.centre; stats.log = data.log; stats.all = Math.round(performance.now() - T0); worker.terminate(); okAll(); onStep(1); break;
      case 'fail': noBase(new Error(data.error)); okAll(); worker.terminate(); break; }
    stats.long = Math.max(stats.long, performance.now() - a); };
  worker.postMessage({ type: 'load', base: here, tier: level, tile: TILE, bust });
  await baseReady; playing = true; stats.ready = Math.round(performance.now() - T0);

  const heightAt = (x, z) => { const u = Math.min(M - 1.001, Math.max(0, (x + 11) / 26 * M - .5)), v = Math.min(M - 1.001, Math.max(0, (z + 16) / 26 * M - .5)), i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * M + i; return (H[o] * (1 - a) + H[o + 1] * a) * (1 - b) + (H[o + M] * (1 - a) + H[o + M + 1] * a) * b; };
  const ground = { texture: tex.value, bounds: new THREE.Vector4(-11, -16, 1 / 26, 1 / 26), level: LEVEL, heightAt };
  function dispose() { worker.terminate(); group.removeFromParent(); for (const m of lands) m.geometry.dispose(); for (const w of woods) { w.far.geometry.dispose(); w.near.geometry.dispose(); } landMat.dispose(); treeMat.dispose(); blank.dispose(); tex.value?.dispose(); for (const id of made) gl.deleteTexture(id); }
  return { group, ground, uniforms: U, treeUniforms: TU, update, setTier, stats, ready, dispose, lands, woods };
}
