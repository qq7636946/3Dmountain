/* 天空、卷雲、遠山(和 index3 同一套,2026-12-29) */
import * as THREE from "three";
import { U, LIGHT } from "./light.js";
import { landscape, highCloud } from "./look.js";
import { packStack } from "./pack.js";
import { SKY_A } from "./mirror.js";

/* 天空（2026-12-26）：蓋滿畫面的一個三角形，畫在最遠處，只補陸地和海沒蓋到的地方。
   顏色全部來自 light.js 的 skyAt；再加很淡的高空卷雲、海平線上遠遠的山。最後加一點點格子狀的抖動，漸層才不會一條一條。 */
const KU = { uCirrus: { value: 1 }, uFar: { value: 1 } };   /* 卷雲、遠山多明顯 */
/* 卷雲怎麼鋪：貼圖座標＝[q·xy, q·zw]＋位移，後面是糊幾階。山谷裡照著太陽擺：一筆一筆橫的、從左下掃過太陽底下，軟一點、寬一點；其他地方照舊 */
const CIR = { day: [.122, -.060, .094, .247, .48, .32, 0], dawn: [.116, .085, .198, -.223, 0.41, 0.05, .25] };
const FS = /* glsl */`precision highp float; precision highp sampler2D; in vec3 D; out vec4 o; ${LIGHT}
uniform sampler2D tFar, tCir, tCloud; uniform float uCirrus, uCirA, uFar, uSkyA, uEstuary, uSeaCirrus; uniform vec4 uCirM; uniform vec3 uCirO;
void main(){
  if(uSkyA<.5){ o=vec4(uSkyMid,0.); return; }
  vec3 d=normalize(D); float y=d.y;
  if(y<-.004){ o=vec4(uSkyLow,1.); return; }
  vec3 c=skyAt(vec3(d.x,max(y,.0),d.z));
  vec3 clearSky=c;
  if(uEstuary<1.){
    float elev=smoothstep(.014,.52,y);
    c*=mix(vec3(1.,1.,1.),vec3(.73,.908,.975),elev);
    // 風把原有的卷雲沿高度切開，兩層雲的移動速率略有差異。
    vec2 q=d.xz/(max(y,0.)+.145);
    vec2 uv=vec2(dot(q,uCirM.xy),dot(q,uCirM.zw))+uCirO.xy;
    uv.y+=.024*sin(uv.x*16.+uTime*.018);
    float ci=texture(tCir,uv+vec2(.00093,-.00028)*uTime,uCirO.z).r;
    vec2 drift=uTime*vec2(.0028,.00155);
    vec3 bank=texture(tCloud,q*.465+drift+vec2(.321,.61)+uCam.xz*.0006).rgb;
    float high=bank.r;
    float forward=max(0.,dot(d,uSunDir)); forward*=forward; forward*=forward;
    float density=clamp((ci*(.61+high*.33)+high*.67-.035)*uCirrus*uCirA,0.,.92)*smoothstep(.018,.222,y);
    vec3 cloud=mix(vec3(.93,.972,1.),vec3(1.04,.983,.907),forward);
    cloud*=mix(vec3(1.),vec3(.705,.79,.895)+vec3(.305,.248,.181)*(bank.g+bank.b*.68),high);
    c=mix(c,cloud,density*.82);
    c+=vec3(.135,.115,.088)*(density*(1.-density)*3.2*forward);
    c+=vec3(.115,.044,.016)*forward*forward*(1.-uDay)*(1.-density);
    float disk=dot(d-uSunDir,d-uSunDir);
    c=mix(c,vec3(1.,.998,.968), (1.-smoothstep(.000165,.00034,disk))*(1.-uDay));
    c+=vec3(.128,.080,.039)*exp(-disk*131.)*(1.-uDay);
  }
  if(uEstuary>0.){
    // 高空捲雲沿用原紋理，低角度淡入水天交界的空氣層與遠海天際柔光。
    vec2 q=d.xz/(max(y,0.)+.16);
    vec2 uv=vec2(dot(q,vec2(.164,-.057))+uTime*.00035,dot(q,vec2(.153,.37)));
    float ci=texture(tCir,uv+vec2(.36,.132)).r;
    float high=smoothstep(.015,.26,y), sunH=max(0.,dot(d,uSunDir)); sunH*=sunH; sunH*=sunH*sunH;
    clearSky*=mix(vec3(1.),vec3(.805,.91,1.),high);
    clearSky+=uGlow*(.028*sunH*(1.-smoothstep(0.,.28,y)));
    clearSky=mix(clearSky,vec3(1.,.993,.961),ci*uCirrus*uSeaCirrus*.68*smoothstep(.018,.155,y));
    c=mix(c,clearSky,uEstuary);
  }
  /* 遠山：一張長條分兩段，出海那邊方位 -45…70 度、陸地後面 140…235 度；仰角 -.2…6.2 度 */
  if(y<.115&&y>-.0035){
    float az=mod(degrees(atan(d.x,-d.z))+90.,360.), v=1.-(degrees(y)+.2)/6.4;
    az=az<195.?min(az-45.,115.):max(az-115.,115.);
    vec4 f=textureLod(tFar,vec2(az/210.,v),0.)*step(0.,az)*step(az,210.);
    vec3 h=mix(uSkyLow,c,.50);
    float base=1.-smoothstep(.001,.033,y);
    vec3 k=mix(vec3(.145,.233,.35),vec3(.49,.572,.649),f.y);
    float air=min(.98,.3+.607*f.z+base*.076);
    k=mix(k,h*.976,air);
    c=mix(c,k,f.x*uFar*step(v,1.));
  }
  o=vec4(c,uSkyA); vec2 u=mod(gl_FragCoord.xy,2.); o.rgb+=(mod(u.x*2.+u.y*3.,4.)*.25-.375)/255.;
}`;
async function createSky(ctx) {
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const uniforms = { ...landscape, ...KU, tCloud: highCloud, uSkyA: SKY_A, tFar: { value: null }, tCir: { value: null }, uCirA: { value: 1 }, uCirM: { value: new THREE.Vector4() }, uCirO: { value: new THREE.Vector3() }, uRot: { value: new THREE.Matrix4() }, uLens: { value: new THREE.Vector4() } };
  const m = new THREE.RawShaderMaterial({ name: "sky", glslVersion: THREE.GLSL3, uniforms, depthWrite: false, depthFunc: THREE.LessEqualDepth, vertexShader: `precision highp float; in vec3 position; uniform mat4 uRot; uniform vec4 uLens; out vec3 D; void main(){ D=mat3(uRot)*vec3(position.xy*uLens.xy+uLens.zw,-1.); gl_Position=vec4(position.xy,1.,1.); }`, fragmentShader: FS });
  const mesh = new THREE.Mesh(g, m); ctx.early?.(mesh); mesh.name = "sky"; mesh.frustumCulled = false; mesh.renderOrder = 2; mesh.visible = false;
  mesh.onBeforeRender = (r, s, cam) => { const e = cam.projectionMatrix.elements; uniforms.uRot.value.extractRotation(cam.matrixWorld); uniforms.uLens.value.set(1 / e[0], 1 / e[5], e[8] / e[0], e[9] / e[5]); m.uniformsNeedUpdate = true; };
  const ready = (async () => { const at = f => new URL("water/" + f, ctx.base).href; uniforms.tFar.value = await packStack(ctx, at("sea-far.webp"), 3, `o=vec4(g(0),g(1),g(2),1.);`, { mip: false, aniso: 1, wrap: THREE.ClampToEdgeWrapping }); await ctx.calm(); uniforms.tCir.value = await packStack(ctx, at("sea-cirrus.webp"), 1, `o=vec4(g(0),0.,0.,1.);`, { aniso: 1 }); mesh.visible = true; })();
  return { object: mesh, ready, uniforms: KU, update(f) { const s = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }; const to = f.explore ? .85 : (1 - s(.355, .495, f.p) * (1 - s(.93, 1.1, f.p))) * (f.p < .5 ? 1 + .52*U.uTone.value : 1.13) + .94*s(.50,.558,f.p)*(1-s(.93,1.1,f.p)), a = uniforms.uCirA, k = f.ease ? f.dt * 1.8 : 9; a.value += Math.min(k, Math.max(-k, to - a.value));   /* 轉向高空時淡出，再讓新的雲層進場 */ if (!f.ease || a.value < .02) { const c = f.p < .5 && !f.explore ? CIR.dawn : CIR.day; uniforms.uCirM.value.fromArray(c); uniforms.uCirO.value.fromArray(c, 4); }   /* 用選單飛過去的時候慢慢淡入淡出，看不到了才換另一種鋪法 */
    if (uniforms.tCir.value) mesh.visible = f.stage !== "under" && f.stage !== "earth" && (f.p < 1.975 || !!f.explore); }, dispose() { m.dispose(); g.dispose(); } };
}
export { KU, CIR, createSky };
