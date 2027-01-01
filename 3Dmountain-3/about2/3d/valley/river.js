/* 河面(和 index3 同一套,2026-12-29) */
import * as THREE from "three";
import { U, both, LIGHT, CAPE } from "./light.js";
import { landscape, seaPalette } from "./look.js";
import { packStack } from "./pack.js";
import { grab } from "./feed.js";
import { WATER, riverWater } from "./water.js";
import { MIRROR, MIRROR_GLSL } from "./mirror.js";

/* 四條河的水面（2026-12-26）。只在有河的地方鋪一張細網格，資料由 bake/river_maps.py 算好：
   網格每點：位置、圖集座標、水流（方向和快慢）、節拍、河口淡出、前後山壁多高。river-map：深度、急流、白沫、太陽。river-tile：小波浪（斜率、泡沫網、斜率平方）。
   顏色、反光、太陽都用 common.js，和海是同一種水。每點讀 3 張（遠）到 6 張（貼近河面時）。 */
const RU = {
  uCalm: { value: .079 },     /* 平靜處的波紋有多斜 */
  uWild: { value: .233 },      /* 急流的波紋有多斜 */
  uSwell: { value: .025 },    /* 大而慢的起伏 */
  uFoam: { value: 1.11 },        /* 白沫多少 */
  uSee: { value: 1.5 },       /* 淺水：越大越快看不到河床 */
  uDark: { value: 4 },        /* 多深就變成深藍 */
  uTint: both(new THREE.Vector3(1.24, 1.60, 1.78), new THREE.Vector3(1.04, 1.67, 1.97)),    /* 貼著水面走的時候，水裡面的顏色（乘在 uDeep 上） */
  uTintHigh: both(new THREE.Vector3(2.00, 2.42, 2.72), new THREE.Vector3(1.49, 2.36, 2.64)) /* 從高處看：同一種鋼藍，亮一點，四條河才看得清楚 */
};
const channel = seaPalette(RU, {
  uCalm: .090, uWild: .249, uSwell: .030, uFoam: 1.24,
  uTint: both(new THREE.Vector3(1.24, 1.60, 1.78), new THREE.Vector3(1.05, 1.62, 2.05)),    /* 貼著水面走的時候，水裡面的顏色（乘在 uDeep 上） */
  uTintHigh: both(new THREE.Vector3(2.00, 2.42, 2.72), new THREE.Vector3(1.63, 2.42, 2.67)) /* 從高處看：同一種鋼藍，亮一點，四條河才看得清楚 */
});
/* 水滴(engine.js 每格填,最近的三顆):uBall=位置、半徑;uBallA=水面細圈多高、陽光聚在水上多亮、水面那道光多亮、水裡多暗 */
const DROP_U = { uBall: { value: [0, 1, 2].map(() => new THREE.Vector4(0, 9, 0, 1)) }, uBallA: { value: [0, 1, 2].map(() => new THREE.Vector4()) }, uBallOn: { value: 0 }, uBallK: { value: new THREE.Vector4(.34, .95, .40, .45) } };
const VS = /* glsl */`precision highp float;
in vec2 aP, aUv, aFlow, aHo; in float aPh, aFade; uniform mat4 viewMatrix, projectionMatrix; uniform float uSwell; ${LIGHT}
out vec3 P; out vec2 vUv, vFlow, vHo, vBig; out float vPh, vFade; out vec4 vAir;
void main(){ P=vec3(aP.x,.004,aP.y); vAir=airMix(P); vUv=aUv; vFlow=aFlow*1.31; vHo=aHo*2.; vPh=aPh*2.; vFade=aFade;
  /* 大起伏：四個方向的長波，慢慢走 */
  vec4 k=vec4(aP.x*1.31+aP.y*.52, aP.x*-.61+aP.y*1.72, aP.x*2.23-aP.y*1.02, aP.x*.83+aP.y*2.71), c=cos(k+uTime*vec4(.62,-.81,.97,1.12)+vec4(0.,1.7,3.1,4.4));
  vBig=uSwell*(vec2(.93,.37)*c.x+vec2(-.33,.94)*c.y*.9+vec2(.91,-.42)*c.z*.55+vec2(.29,.96)*c.w*.5); gl_Position=projectionMatrix*viewMatrix*vec4(P,1.); }`;
const FS = /* glsl */`precision highp float; precision highp sampler2D;
in vec3 P; in vec2 vUv, vFlow, vHo, vBig; in float vPh, vFade; in vec4 vAir; out vec4 o;
uniform sampler2D tMap, tTile; uniform float uCalm, uWild, uFoam, uSee, uDark; uniform vec3 uTint, uTintHigh; uniform vec4 uBall[3], uBallA[3]; uniform float uBallOn; uniform vec4 uBallK;
${LIGHT}
${WATER}
${MIRROR_GLSL}
const float T=2.6; const bool FINE=__F__;
/* 水滴底下的水。rings：動的時候才有的細圈，順著真的水波走；pool：太陽穿過水滴，照進水裡的一片柔光（被波面切成一絲一絲，所以是水自己亮起來，不是浮在上面的一塊白）；dusk：那片光外圍很淡的影子 */
vec2 rings(vec2 w, vec2 a, inout float lead, inout float pool, inout float dusk){ vec2 g=vec2(0.); for(int i=0;i<3;i++){ vec4 A=uBallA[i], B=uBall[i]; if(A.x+A.y+A.w<.004) continue; float k=1./B.w; vec2 q=(w-B.xz+a*.24)*k; float r=length(q)+1e-3;
    if(r<4.3&&A.x>.002){ float ph=r*10.8-uTime*2.65, c=smoothstep(.21,.87,r)*(1.-smoothstep(.94,4.2,r)); g+=q/r*A.x*(sin(ph)+.32*sin(2.*ph-.75))*c*.082; lead+=A.x*(.10*exp(-r*r*1.5)+.05*smoothstep(3.,.4,r)*pow(max(sin(ph+.5),0.),6.)); }
    if(A.y+A.w>.002){ float up=max(uSunDir.y,.22); vec2 d=uSunDir.xz/length(uSunDir.xz), e=(w+uSunDir.xz*(B.y/up)+a*2.4)*k-B.xz*k; e=vec2(dot(e,d)*up,dot(e,vec2(-d.y,d.x))); float m=dot(e,e); if(m<7.){ float n=sqrt(m), web=.5+.5*sin(e.x*7.+a.x*19.+uTime*.6)*sin(e.y*6.-a.y*21.-uTime*.45); pool+=A.y*(.55*exp(-m*2.6)+.25*exp(-m*.9))*(.55+1.1*web*web); dusk+=A.w*smoothstep(1.75,.55,n); } } } return g; }
vec2 jump(float n){ return fract(n*vec2(.7548777,.5698403)); }
/* 順流的小波浪：兩拍輪流，各自漂一小段再換位置；除以 √(兩拍平方和) 才不會一明一暗。回傳 斜率 xy、泡沫、斜率平方 */
vec4 flowTile(float s, float cov, float soft, float t0){
  float t=uTime/T+vPh+t0, a=fract(t), b=fract(t+.5), wa=1.-abs(2.*a-1.), wb=1.-wa, n=1./sqrt(wa*wa+wb*wb);
  vec2 q=P.xz/s, d=vFlow*(T/s); vec4 A=texture(tTile,q-d*(a-.5)+jump(floor(t))), B=texture(tTile,q-d*(b-.5)+jump(floor(t+.5)+37.));
  vec2 e=vec2(1.-cov,1.-cov+soft+cov*.6); return vec4(((A.xy-.5)*wa+(B.xy-.5)*wb)*7.2*n, smoothstep(e.x,e.y,A.b)*wa+smoothstep(e.x,e.y,B.b)*wb, (A.a*wa*wa+B.a*wb*wb)*n*n*16.); }
void main(){
  vec3 V=uCam-P; float L=length(V); V/=L;
  vec4 m=textureLod(tMap,vUv,clamp(log2(L*.028),0.,2.)); float dep=m.r*m.r*2., r=m.g, sun=m.a, near=1.-smoothstep(10.,24.,L);
  float cov=m.b*uFoam*(1.-smoothstep(66.,72.,P.z)), amp=mix(uCalm,uWild,r*(.2+.8*r)), high=smoothstep(3.,20.,uCam.y), sea=smoothstep(74.5,56.5,P.z), rim=smoothstep(.02,.6,dep); dep=mix(dep,2.2,smoothstep(72.5,67.5,P.z));
  vec4 w=flowTile(FINE?5.92:3.55,cov*mix(FINE?.85:.72,.68,high),.62,0.); vec2 s=w.xy*amp*.8; float ms=w.w*amp*amp*.64, fo=w.z;
  if(FINE&&near>.0){ vec4 k=flowTile(1.76,cov*.96,.52,.31); s+=k.xy*amp*.62*near; ms+=k.w*amp*amp*.38*near; fo=mix(fo,k.z*(.35+.65*smoothstep(0.,.5,w.z+cov*.4)),near); }
  float v=mix(.00064,.0007,uEstuary)+r*.0022+max(ms-dot(s,s),0.)*.5+(FINE?1.-near:1.)*amp*amp*.35; s+=vBig*(1.+sea*1.5); float lead=0.; float pool=0., dusk=0.; if(uBallOn>.5) s+=rings(P.xz,s,lead,pool,dusk);
  /* 背對鏡頭的波面其實被前面的浪擋住：把它壓平，才不會冒出一塊一塊的亮片 */
  float vl=length(V.xz)+1e-4, sl=max(0.,dot(s,V.xz)/vl), lim=max(.0001,V.y*.85/vl); s-=(V.xz/vl)*(sl*sl/(lim+sl));
  vec3 N=normalize(vec3(-s.x,1.,-s.y)); float c=max(dot(N,V),.02), edge=smoothstep(mix(.016,.025,uEstuary),mix(.167,.14,uEstuary),dep), F=waterF(c,v)*edge, amb=1./(1.+(vHo.x+vHo.y)*.8);
  /* 倒影：山道裡用真的倒影；從高處看，用算好的山壁高度分出山和天空 */
  vec3 sky=waterSky(V,N,v), R=reflect(-V,N), ref=sky;
  if(uMirror<.999){ float h=mix(vHo.y,vHo.x,smoothstep(.3,-.3,R.z)), wall=1.-smoothstep(h*.75-.02,h*1.2+.06,abs(R.y)/length(R.xz)+sqrt(v)*.35);
  ref=mix(sky,mix(vec3(.019,.033,.044),vec3(.020,.024,.028),uEstuary)*uAmb,wall*mix(.87,.9,uEstuary)); }
  if(uMirror>.002){ R.y=abs(R.y)+sqrt(v)*.12; vec4 g=uMirrorM*vec4(P+normalize(R)*min(9.,dep*2.4+.06),1.), q;   /* 離岸越近，倒影裡的東西就越近 */
    vec2 e=g.xy/g.w, z=vec2(textureSize(tMirror,0)), gx=dFdx(e)*z, gy=dFdy(e)*z; float bl=sqrt(v)*.56, lod=.695+bl*43.; lod+=1.5*smoothstep(.5,4.,.5*log2(max(dot(gx,gx)+dot(gy,gy),1e-4))-lod+2.);   /* 倒影拉扯得越厲害就取越模糊的一層，才不會有鋸齒和一圈一圈的線 */
    q=textureLod(tMirror,e+vec2(0.,bl*.3),lod); vec3 rk=q.rgb*q.rgb; rk=mix(rk,dot(rk,vec3(.3,.59,.11))*vec3(.79-.19*uTone,1.06,1.26+.25*uTone),.4+.42*uTone)*(1.-.16*uTone); ref=mix(ref,mix(sky,rk,q.a),uMirror); }   /* 岩壁的倒影收掉一點褐色，河才跟海同一個藍 */
  /* 海的平面從 z -42 開始：河在那之前先變成不透明，再慢慢淡出，才看不到一條直線 */
  float A=mix(max(1.-exp(-dep*uSee),smoothstep(.45,.95,dep)),1.,smoothstep(77.5,69.,P.z)), k=1.-(1.-A)*(1.-F);
  float bank=1.-smoothstep(.08,.76,dep), surge=clamp(r*r+max(0.,w.z),0.,1.);
  float lift=clamp(-dot(s,V.xz)*4.6,0.,.76)+r*r*mix(1.1,2.45,high);
  float depth=dep*uDark*mix(1.,.53,max(high,sea));
  vec3 body=waterBody(depth,sun,lift)*mix(mix(uTint,uTintHigh,high),vec3(1.77,2.19,2.29),sea);
  // 讓河床只在淺灘與浪峰透光，河心保持深藍；逆光淺急流加入碧綠次表面透射與岩岸張力細水線。
  body*=1.+clamp(.20*w.y+.325*surge,-.29,.48)*high;
  float rFwd=max(0.,dot(-V,normalize(uSunDir+vec3(0.,-.32,0.)))); rFwd*=rFwd*rFwd;
  body+=vec3(.014,.074,.070)*rFwd*sun*(1.-smoothstep(.08,1.35,dep))*(.32+lift)*edge;
  body+=vec3(.004,.049,.036)*bank*edge*(.18+.82*sun)*clamp(.78+.32*w.x,0.,1.38);
  vec3 X=body*mix(amb,1.,sun*.6)*A*(1.-F)+ref*F;
  float meniscus=exp(-dep*25.)*smoothstep(.005,.030,dep)*(1.-sea);
  X+=uSkyLow*meniscus*(.048+.072*sun);
  vec3 glint=waterGlint(V,N,v)*sun*edge*mix(1.,.36,high);
  X+=glint/(1.+glint.x*mix(1.5,2.4,high));
  X+=vec3(.108,.31,.431)*lead*(1.-F*.5);
  X*=1.-min(dusk,.6)*sun*uBallK.x; X+=(body*uBallK.y+vec3(.055,.100,.098)*uBallK.z)*pool*(.15+.85*sun)*(1.-F)*edge;
  if(uBallOn>.5) for(int i=0;i<3;i++){ float A=uBallA[i].z*uBallK.w; if(A<.002) continue; vec3 Q=uBall[i].xyz-P; float d=length(Q); if(d<18.){ float h=max(dot(N,normalize(V+Q/max(.0001,d))),0.); h*=h; h=(1.-h)/max(h,.05); X+=uSkyLow*vec3(.80,1.,1.20)*(exp(-h/.0050)+exp(-h/.026)*.34)*A*(1.-smoothstep(9.,18.,d))*edge; } }   /* 碎光太亮會像破圖，收在一半以內；從高處看再收一點 */
  float wash=high*(1.-sea)*edge*bank*clamp(.26+.42*w.x+.32*r,0.,1.);
  fo=min(fo*(1.22+cov*.39)+m.b*high*.088+wash*.34,.90);
  X=mix(X,uFoamC*(.72+.5*fo+dot(s,uSunDir.xz)*1.6)*(mix(vec3(.62,.82,1.),vec3(1.),sun)*(.42*uAmb*amb+.62*sun*uSun)),fo);
  k=max(k,fo);
  k=clamp(k,.001,1.); vec3 C=sqrt(max(X/k,0.))*vAir.a+vAir.rgb; k*=vFade*smoothstep(62.,68.3,P.z)*mix(rim,1.,smoothstep(69.,72.5,P.z)); o=vec4(C*k,k); }`;
async function createRiver(ctx) {
  const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: FS.replace("__F__", String(ctx.tier !== "low")), side: THREE.DoubleSide, forceSinglePass: true, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { ...landscape, ...riverWater, ...MIRROR, ...channel, ...DROP_U, tMap: { value: null }, tTile: { value: null } } }); ctx.early?.(new THREE.Mesh(ctx.blank, m));
  const url = f => ctx.base + "water/" + f, [info, bin] = await Promise.all([grab(url("river-info.json")).then(r => r.json()), grab(url("river-mesh.bin")).then(r => r.arrayBuffer())]);
  const n = info.verts, g = new THREE.BufferGeometry(), buffers = new Map(), at = (k, T, o, size, norm) => { const b = T.BYTES_PER_ELEMENT, ib = buffers.get(T) || new THREE.InterleavedBuffer(new T(bin, 0, n * 16 / b), 16 / b); buffers.set(T, ib); g.setAttribute(k, new THREE.InterleavedBufferAttribute(ib, size, o / b, norm)); };
  /* 位置是 1/200 單位的整數，其他都是 0–1 或 -1–1 */
  { const s = new Int16Array(bin, 0, n * 8), p = new Float32Array(n * 2); for (let i = 0; i < n; i++) { p[i * 2] = s[i * 8] / info.pos; p[i * 2 + 1] = s[i * 8 + 1] / info.pos; } g.setAttribute("aP", new THREE.BufferAttribute(p, 2)); }
  at("aUv", Uint16Array, 4, 2, true); at("aFlow", Int8Array, 8, 2, true); at("aPh", Int8Array, 10, 1, true); at("aFade", Uint8Array, 11, 1, true); at("aHo", Uint8Array, 12, 2, true);
  g.setIndex(new THREE.BufferAttribute(info.bits === 16 ? new Uint16Array(bin, n * 16, info.index) : new Uint32Array(bin, n * 16, info.index), 1));
  const mesh = new THREE.Mesh(g, m); mesh.name = "river"; mesh.renderOrder = 4; mesh.frustumCulled = false; mesh.visible = false;
  // 由連續河面索引建小區段。鏡外首尾不送進頂點著色器，仍然只發出一次繪製（2027-01-02 起電腦也一樣）。
  {
    const span=192*3, I=g.index.array, P=g.attributes.aP.array;
    const bounds=[], fr=new THREE.Frustum(), clip=new THREE.Matrix4(), prev=new THREE.Matrix4();
    for(let start=0;start<I.length;start+=span){
      const box=new THREE.Box3();
      for(let i=start, end=Math.min(I.length,start+span);i<end;i++) {
        const t=I[i]*2,x=P[t],z=P[t+1];
        box.min.x=Math.min(box.min.x,x); box.max.x=Math.max(box.max.x,x);
        box.min.z=Math.min(box.min.z,z); box.max.z=Math.max(box.max.z,z);
      }
      box.min.y=.004; box.max.y=.004; bounds.push(box.expandByScalar(.015));
    }
    mesh.onBeforeRender=(_,__,cam)=>{
      clip.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
      if(prev.equals(clip))return;
      prev.copy(clip);fr.setFromProjectionMatrix(clip);
      let left=0,right=bounds.length;
      while(left<right && !fr.intersectsBox(bounds[left]))left++;
      while(right>left && !fr.intersectsBox(bounds[right-1]))right--;
      g.setDrawRange(left*span,Math.max(0,Math.min(right*span,I.length)-left*span));
    };
  }

  const RGBA = "o=vec4(g(0),g(1),g(2),g(3));";
  const ready = (async () => { m.uniforms.tMap.value = await packStack(ctx, url("river-map.webp"), 4, RGBA, { wrap: THREE.ClampToEdgeWrapping, aniso: 1 }); await ctx.calm(); m.uniforms.tTile.value = await packStack(ctx, url("river-tile.webp"), 4, RGBA, { aniso: ctx.tier === "low" ? 2 : 4 }); })(); let ok = false; ready.then(() => { ok = true; });
  return { object: mesh, ready, uniforms: RU, update(f) { mesh.visible = ok && !(f.pose?.u > CAPE.away + 2) && f.stage !== "under" && f.stage !== "earth"; }, dispose() { g.dispose(); m.uniforms.tMap.value?.dispose(); m.uniforms.tTile.value?.dispose(); m.dispose(); } };
}
export { RU, DROP_U, createRiver };
