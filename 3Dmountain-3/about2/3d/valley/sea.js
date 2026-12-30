/* 外海(和 index3 同一套,2026-12-29) */
import * as THREE from "three";
import { U, both, LIGHT, CAPE } from "./light.js";
import { landscape, seaPalette, uEstuary, ss } from "./look.js";
import { packStack } from "./pack.js";
import { WATER, riverWater } from "./water.js";
import { MIRROR, MIRROR_GLSL } from "./mirror.js";

/* 海（2026-12-26）：河口以外的水面，一直到海平線。一塊平面、兩層波浪貼圖、一張海岸圖、一張白沫花邊，加上倒影。
   光和顏色跟河共用 water/common.js。先算線性光，最後才開根號。
   白沫：海岸圖知道每一點離岸多遠，一道一道往岸邊推、碎開、退回去，留下慢慢破掉的花邊。花邊跟著波浪晃，底下的水也變淺，所以是水的一部分。 */
const SU = {
  uWaveA: { value: .066 }, uWaveB: { value: .092 },   /* 大浪、小浪多斜 */
  uSwell: { value: .036 },                            /* 很長的湧浪多斜 */
  uFoam: { value: 1.17 },                                /* 岸邊白沫多少 0–1.5 */
  uCaps: { value: 1 },                                /* 海上小白浪多少 0–2 */
  uSheen: { value: .73 },                              /* 中段海面多照一點天空：0＝照物理算，會偏暗 */
  uSunGlow: { value: .5 },                            /* 朝太陽那一側海面的碎光 0–1 */
  uEase: { value: 0 },                                /* 1＝四條河到大海那一段：太陽的反光收柔 */
  uSwash: { value: 8 },                               /* 一道浪幾秒 */
  uDeep: both(new THREE.Vector3(.014,.094,.157), new THREE.Vector3(.007,.077,.162))   /* 外海的深水：比河亮一點的鋼藍，不要變成深藏青（只管海，不動河） */
};
const ocean = seaPalette(SU, {
  uWaveA: .076, uWaveB: .093, uSwell: .034, uFoam: 1.26, uSheen: .83,
  uDeep: both(new THREE.Vector3(.020,.091,.164), new THREE.Vector3(.008,.062,.127))   /* 外海的深水：比河亮一點的鋼藍，不要變成深藏青（只管海，不動河） */
});
const VS = /* glsl */`precision highp float; in vec3 position; uniform mat4 viewMatrix, projectionMatrix; uniform vec3 uShift; out vec3 P;
void main(){ P=position; vec4 c=projectionMatrix*viewMatrix*vec4(P-uShift,1.); c.z=min(c.z,c.w*.99999); gl_Position=c; }`;   /* 最遠那圈超過鏡頭能看的距離，壓回來 */
const FS = /* glsl */`precision highp float; precision highp sampler2D; in vec3 P; out vec4 o;
${LIGHT}${WATER}${MIRROR_GLSL}
uniform sampler2D tWave, tFoam; uniform float uWaveA, uWaveB, uFoam, uCaps, uSwash, uSwell, uSheen, uSunGlow, uEase, uPx;
const mat2 RA=mat2(.978,.208,-.208,.978), RB=mat2(.829,-.559,.559,.829), RC=mat2(.777,.629,-.629,.777);   /* 兩層浪走的方向差 46 度 */
float sm(float a,float b,float x){ return smoothstep(a,b,x); }
void main(){
  vec2 p=P.xz; vec3 V=uCam-P; float l=length(V); V/=l; float px=l*uPx/max(V.y,.08);   /* px＝一個畫素蓋住海面多長 */
  const vec4 m=vec4(1.);      /* 出口外面就是深海:不用讀海岸圖,少一張貼圖 */
  float d=m.x*m.x*16.5-.5, depth=m.y*m.y*9., ex=m.z, lit=.35+.65*m.w;
  /* 風吹過的大片明暗：從高處看不會整片一樣 */
  vec4 g=textureLod(tFoam,p*vec2(.0031,.0052)+vec2(uTime*.0011,-uTime*.0016),log2(max(1.,px*1.71))); float gust=g.y;
  /* 兩層浪：大小差 4.6 倍，照各自該有的速度走；再加兩道很長的湧浪（用算的） */
  vec4 a=texture(tWave,RA*p/71.-vec2(0.,uTime*.0245)), b=textureLod(tWave,RB*p/13.85-vec2(0.,uTime*.0530),log2(max(1.,px*24.))); float ga=uWaveA*(.5+.5*ex), gb=uWaveB*(.35+.95*gust)*(.45+.55*ex);
  float kb=1.-.78*sm(.030,.085,px), ka=1.+.35*sm(.03,.10,px)*V.y; vec2 sa=(a.xy-.5)*8.*ka, sb=(b.xy-.5)*8.*kb;   /* 高處往下看：小浪比一個畫素還細，交叉起來像布紋，收進粗糙度；大浪清楚一點 */ float v=ga*ga*max(a.z*8.-dot(sa,sa),0.)+gb*gb*max(b.z*8.-dot(sb,sb),0.)+.0012+.0022*gust; float top=sm(.52,.90,V.y), flat_=mix(1.,mix(.32,.34,uEstuary),top); vec2 s=(sa*ga*flat_)*RA+(sb*gb)*RB;
  float w1=dot(p,vec2(.072,.232))-uTime*.77+g.z*5., w2=dot(p,vec2(-.060,.345))-uTime*.93+gust*4.; s+=uSwell*flat_*ex*(vec2(.296,.955)*cos(w1)*(.6+.4*sin(w2*.23+1.))+vec2(-.171,.985)*cos(w2)*.6)*exp(-l*.0025);
  float nr=1.-sm(16.,46.,l); if(nr>.01) s+=((textureLod(tWave,RC*p/4.3-vec2(0.,uTime*.105),log2(max(px*70.,1.))).xy-.5)*(mix(.51,.42,uEstuary)*nr*(.45+.8*gust)))*RC;   /* 很近才看得到的細紋 */
  const float rip=0.;
  float vl=length(V.xz)+1e-4, sl=max(dot(s,V.xz)/vl,0.), lim=V.y*.9/vl; s-=V.xz/vl*(sl-sl/(1.+sl/lim));   /* 背對鏡頭的浪面會被前面的浪擋住：壓平，才不會冒出一塊一塊平平的亮片 */
  vec3 N=normalize(vec3(-s.x,1.,-s.y)); float up=max(a.w-.5,0.)*1.6+max(b.w-.5,0.)*.5+clamp(rip*2.2,-.25,.55), ns=max(dot(N,uSunDir),0.);
  // 岸邊的退浪與外海碎白帽共用一張圖；遠處以同一個風場的波峰代替細泡。
  vec2 foamUV=p/9.7+s*.125+vec2(-.0027,.005)*uTime;
  vec3 f=g.xyz;
  float froth=1.-sm(5.,8.,d)*sm(.118,.29,px);
  if(froth>0.)f=mix(f,textureLod(tFoam,foamUV,log2(max(1.,px*38.))).xyz,froth);
  float n=f.z-.5,den=0.,lace=f.x;
  if(d<8.){
    float off=.5*sin(p.x*.17+1.7*sin(p.y*.21+.6))+.35*sin(p.x*.43+2.1);
    float c=fract(uTime/uSwash+off), dd=d+n*.83, e=sm(.02,.56,ex);
    float hit=exp(-c*5.)+sm(.86,1.,c), xf=2.9*ex*pow(1.-c,1.3)*(.75+.25*sin(p.x*.71+p.y*.53));
    float z=dd-xf, front=sm(-.22,.08,z)*exp(-max(z,0.)/(.22+.70*c))*sm(.05,.5,c);
    float band=exp(-max(dd,0.)*2.09)*sm(-.38,.02,d);
    den=clamp((band*(.56+.30*hit+.34*n)+e*front*.60+exp(-max(d,0.)*.933)*(.24-.18*c)*(.64+1.3*n))*uFoam,0.,.92);
    if(den>.015)lace=mix(lace,textureLod(tFoam,p/3.4+s*.16,log2(max(px*110.,1.))).x,.38);
  }
  float cap=sm(.0,.16,(b.w-.5)+(a.w-.5)*.9+(gust-.5)*.34+n*.22-.474)*sm(.2,.8,ex)*uCaps*(1.-sm(.5,.8,V.y));
  float fw=.155+min(px*.69,.21), fo=sm(1.-den-fw,1.-den+fw,lace)*sm(.02,.13,den);
  cap*=(.24+.76*f.x)*sm(12.,48.,l); cap*=cap;
  float fm=max(fo*(.40+.47*den),cap*.94);
  /* 水：朝太陽的浪面亮一點，背太陽的暗一點；淺的地方底下有深有淺，不會是一圈均勻的光 */
  float dz=max(depth+(n*2.35+(g.z-.5)*2.)*sm(.4,3.,depth),0.);
  float slope=max(mix(1.,ns/uSunDir.y,lit*mix(.9,1.5,top)),mix(.56,.86,top));
  vec3 body=waterBody(dz,lit,up)*(.82+.36*gust)*slope*(1.+.18*(g.z-.5)*top);
  body*=mix(vec3(1.),vec3(.62,.60,.65),sm(.40,.85,V.y)*sm(1.,6.,dz));
  body=mix(body,uShoal*(.44+.62*lit),min(den*.63,.56)); v+=fm*.03;
  float F=waterF(max(dot(N,V),.02),v); F+=uSheen*(1.-.6*uTone)*F*(1.-F); vec3 sky=waterSky(V,N,v);
  vec2 q=-V.xz/vl; float hill=max(sm(.45,.80,q.y),.42*sm(.40,.86,q.x)*sm(.05,.40,-q.y)*sm(.055,.004,V.y));   /* 遠山腳下的水照到的是山，不是天空，比較暗 */
  sky*=mix(vec3(1.),vec3(.60,.70,.79),hill*sm(.16,.03,V.y)*sm(60.,220.,l));
  if(uMirror>.001){ vec4 r=mirrorAt(P,s,v); r.rgb=mix(r.rgb,dot(r.rgb,vec3(.3,.59,.11))*vec3(.88,1.,1.12),.5); sky=mix(sky,r.rgb,r.a*.86); }   /* 草的倒影收掉一半顏色，海才不會發黃 */
  vec2 sz=uSunDir.xz/length(uSunDir.xz); float az=max(dot(-V.xz/vl,sz),0.), sg=az*az*az*az*sm(.80,.20,V.y)*uSunGlow, tw=sm(-.015,.075,-dot(s,sz))*(.55+.9*gust);   /* 朝太陽那一側的海面有一片碎光與波峰翡翠色次表面透光 */
  float sss=clamp(up,0.,.85)*(.32+.68*az*az)*(1.-sm(2.4,11.5,dz))*lit;
  body+=vec3(.015,.086,.092)*sss*uSun;
  vec3 col=body*(1.-F)+sky*F+(waterGlint(V,N,v)*mix(1.,.62,uEase)+uSunC*uSun*sg*tw*mix(1.,.32,uEase))*lit*mix(1.,sm(.5,12.,d),uEase);
  vec3 fc=uFoamC*(.42*uAmb+1.35*lit*uSun*ns*.384/uSunDir.y)*(.62+.44*lace)*(.93+.15*sm(-.03,.08,-dot(s,sz))); fc=mix(fc,body*2.2,.24); col=mix(col,fc,fm);   /* 白沫裡透一點海的顏色與受光起伏，才像是水的一部分 */
  col=waterOut(col,P)*mix(vec3(1.),vec3(.86,.87,.875),hill*sm(80.,300.,l));
  /* 海平線：最遠處慢慢變成天空的顏色 */
  if(l>250.){ float far=1.-exp(-max(l-250.,0.)*.0011); vec3 hz=skyAt(normalize(vec3(-V.x,.004,-V.z)));
  col=mix(col,mix(hz*.988,hz*vec3(.674,.754,.792),hill*(.81-.385*sm(.10,1.,far))),far*.94); }
  o=vec4(col,clamp(sm(-.02,.34,depth)*.75+sm(.3,.9,depth)*.25+fm*.6,0.,1.));
}`;
/* 平面：中間挖掉陸地和河（x ±128、z -42 以後），外圈一直到 60000 */
function plane() {
  const X = [-6e4, -4000, -700, -128, -40, 40, 128, 700, 4000, 6e4], Z = [-6e4, -4000, -700, -200, -120, -80, -37, 128, 700, 4000, 6e4], P = [], I = [], w = X.length; for (const z of Z) for (const x of X) P.push(x, 0, z);
  for (let j = 0; j < Z.length - 1; j++) for (let i = 0; i < w - 1; i++) { if (X[i] >= -128 && X[i + 1] <= 128 && Z[j] >= -37 && Z[j + 1] <= 128) continue; const a = j * w + i, b = a + 1, c = a + w, d = c + 1; I.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(I); return g;
}
async function createSea(ctx) {
  const at = f => new URL("water/" + f, ctx.base).href, hi = ctx.tier !== "low", uniforms = { ...landscape, ...riverWater, ...ocean, ...MIRROR, tWave: { value: null }, tFoam: { value: null }, uPx: { value: .0008 }, uShift: { value: new THREE.Vector3(...CAPE.shift) }, uCam: { value: new THREE.Vector3() }, uMirrorM: { value: new THREE.Matrix4() } }, back = new THREE.Matrix4().makeTranslation(-CAPE.shift[0], 0, -CAPE.shift[2]);
  const m = new THREE.RawShaderMaterial({ name: "sea", glslVersion: THREE.GLSL3, uniforms, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false }), mesh = new THREE.Mesh(plane(), m); ctx.early?.(mesh); mesh.name = "sea"; mesh.frustumCulled = false; mesh.renderOrder = 3; mesh.visible = false;
  const ready = (async () => {
    uniforms.tWave.value = await packStack(ctx, at("sea-wave.webp"), 3, `vec2 s=(vec2(g(0),g(1))-.5)*8.; o=vec4(g(0),g(1),min(dot(s,s)/8.,1.),g(2));`, { aniso: hi ? 4 : 2 }); await ctx.calm();
    uniforms.tFoam.value = await packStack(ctx, at("sea-foam.webp"), 3, `o=vec4(g(0),g(1),g(2),1.);`, { aniso: 1 }); await ctx.calm();
    mesh.visible = true;
  })();
  return { object: mesh, ready, uniforms: SU, update(f) { if (!uniforms.tFoam.value) return; uniforms.uCam.value.copy(ctx.camera.position).add(uniforms.uShift.value); uniforms.uMirrorM.value.multiplyMatrices(MIRROR.uMirrorM.value, back); SU.uEase.value = f.explore ? 0 : ss(.56, .66, f.p); uniforms.uPx.value = 2 * Math.tan(ctx.camera.fov * Math.PI / 360) / ctx.renderer.domElement.height; mesh.visible = f.stage !== "under" && f.stage !== "earth" && (!f.pose || f.pose.u > 18 || !!f.explore); }, dispose() { m.dispose(); mesh.geometry.dispose(); } };
}
export { SU, createSea };
