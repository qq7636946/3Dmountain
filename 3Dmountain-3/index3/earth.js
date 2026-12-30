/* index3 · 固定地軸，鏡頭只在視窗尺寸改變時重算。主圖、近景、雲影共用一次球面繪製。
   Surface data: NASA Earth Observatory, Blue Marble Next Generation (August 2004),
   topography & bathymetry. Derived colour and relief baked before upload.
   https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography-bathymetry/ */
import * as THREE from "three";
import { clamp, ss } from "../index-v4/core/road.js";
import { GRADE } from "../index-v4/end/clouds.js";
const OLD = new URL("../versions/rise-smooth-20261215/", import.meta.url);
const RAD = Math.PI / 180;
export const ORBIT = {
  wide: { screens: 2.05, start: 149, arc: 29, stop: .35 },
  tall: { screens: 1.65, start: 135.5, arc: 13.5, stop: .32 }
};
export const LOOK = { cloud: .84, shadow: .22, at: [.402, -.030], drift: .0004, air: .63, glow: 1.08, wide: .66, title: .62 };
const CITY = [["TAIPEI", 25.03, 121.56, "HQ"], ["HONG KONG", 22.32, 114.17], ["SHANGHAI", 31.23, 121.47], ["TOKYO", 35.68, 139.65], ["SEOUL", 37.57, 126.98], ["SINGAPORE", 1.35, 103.82], ["SYDNEY", -33.87, 151.21]];
const SKY = `varying vec2 v; uniform vec3 uGlobe; uniform vec2 uGlow; uniform float uAspect;
${GRADE}
void main(){ vec2 d=(v-uGlobe.xy)*vec2(uAspect,1.); float g=length(d)-uGlobe.z; vec3 c=grade(mix(vec3(.205,.345,.475),vec3(.040,.105,.185),pow(smoothstep(-.02,.86,g),.55)));
  /* 太陽在左上：亮光貼著邊緣，往外慢慢散掉 */
  float h=max(g,0.), s=clamp(.5+.5*dot(normalize(d),vec2(-.66,.751)),0.,1.); s=pow(s,5.);
  vec3 l=vec3(.88,.955,1.)*(exp(-h/.011)*.62+exp(-h/.042)*.38)*uGlow.x*s+vec3(.52,.74,.95)*(exp(-h/.095)*.60+exp(-h/.30)*.40)*uGlow.y*s; c=1.-(1.-c)*(1.-min(l,1.));
  c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.; gl_FragColor=vec4(c,1.); }`;

const VERT = `
varying vec2 vUv;
varying vec3 vN;
void main(){
  vUv=uv; vN=mat3(modelMatrix)*position;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const LAND = `
uniform sampler2D uBase,uRegion,uClouds,uDeck;
uniform vec3 uSun,uRim;
uniform vec2 uRes,uOff;
uniform vec4 uBox;
uniform float uDetail,uSunEnergy,uDrift,uTime,uCloudAmount,uShadow,uAir,uTitle,uScrim;
varying vec2 vUv;
varying vec3 vN;
${GRADE}
void main(){
  vec3 n=normalize(vN), eye=normalize(cameraPosition-n);
  float f=clamp(dot(n,eye),0.,1.),sun=dot(n,uSun);
  float day=smoothstep(-.26,.66,sun);
  // East Asia tile, feathered inside its bounds. Both textures share the same grade.
  vec2 ll=(vUv-.5)*vec2(360.,180.);
  vec2 local=(ll-vec2(88.,1.))/vec2(66.,44.);
  vec2 d=min(local,1.-local);
  float activeTile=smoothstep(0.,.12,min(d.x,d.y))*uDetail;
  vec3 land=mix(texture2D(uBase,vUv).rgb,texture2D(uRegion,local).rgb,activeTile);
  float water=smoothstep(.0,.055,land.b-land.g);
  vec3 c=land*(.65+.52*day)*uSunEnergy+vec3(.006,.017,.033);
  // Broad, low sun glitter belongs only to the ocean, never to the mountains.
  float spec=max(dot(n,normalize(eye+uSun)),0.);
  c+=vec3(.69,.88,1.)*water*(.092*pow(spec,22.)+.13*pow(spec,132.));
  vec2 p=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y);
  vec2 gap=max(max(uBox.xy-p,p-uBox.zw),0.)/uRes.y;
  float textMask=uTitle*(1.-smoothstep(0.,.17,length(gap)));
  vec2 taiwan=(ll-vec2(121.,23.7))/vec2(4.8,5.2);
  float clearAir=1.-smoothstep(.06,1.,dot(taiwan,taiwan));
  // One moving cloud field and its displaced shadow, sampled in the same UV frame.
  vec2 wind=vec2(uTime*uDrift,0.);
  vec3 m=texture2D(uDeck,vUv*vec2(6.,5.6)+wind*7.).rgb;
  vec2 q=vUv+uOff+wind+(m.br-.5)*vec2(.0042,.006);
  float a=texture2D(uClouds,q).r;
  float lee=textureLod(uClouds,q+vec2(-.0032,.004),1.3).r;
  float veil=textureLod(uClouds,q+vec2(.31,.07),3.6).r;
  float cover=smoothstep(.11,1.,a*.83+veil*.28+(m.r-.5)*.62-.07);
  float feather=smoothstep(.0,.22,f)*(1.-textMask)*(1.-.82*clearAir);
  float cloud=(cover+(1.-cover)*.17*veil)*uCloudAmount*feather;
  float lit=clamp(1.-(lee-a)*.61,.57,1.12)*(.49+.51*day)*(.84+.22*m.g);
  c*=1.-smoothstep(.2,.87,lee)*uShadow*feather;
  c=mix(c,mix(vec3(.45,.58,.73),vec3(.95,.98,1.),min(1.,lit)),cloud);
  // View-angle scattering and a thin sunlit limb on the actual sphere.
  float fade=1.-f;
  c=mix(c,vec3(.69,.846,.984),fade*fade*uAir*(.4+.6*day));
  c=mix(c,uRim,pow(fade,12.)*(.27+.62*day));
  c+=vec3(.36,.45,.52)*pow(fade,32.)*day;
  c=mix(c,vec3(.018,.061,.108),textMask*uScrim);
  gl_FragColor=vec4(grade(c),1.);
}`;

export function createEarth({ renderer, pins: host, tier, phone, still }) {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .05, 20), ball = new THREE.Group(), blank = new THREE.DataTexture(new Uint8Array([30, 30, 30, 255]), 1, 1); blank.needsUpdate = true; scene.add(ball);
  const su = { uGlobe: { value: new THREE.Vector3(.5, -1, 1) }, uAspect: { value: 1 }, uGlow: { value: new THREE.Vector2(LOOK.glow, LOOK.wide) } }, sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: "varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,1.,1.); }", fragmentShader: SKY, uniforms: su, depthTest: false, depthWrite: false })); sky.frustumCulled = false; sky.renderOrder = -1; scene.add(sky);
  const u = {
    uBase: {value: blank}, uRegion: {value: blank}, uDetail: {value: 0},
    uSun: {value: new THREE.Vector3(-.55,.62,.56).normalize()}, uSunEnergy: {value: 1},
    uRim: {value: new THREE.Color(.72,.902,1)}, uAir: {value: LOOK.air},
    uClouds: {value: blank}, uDeck: {value: blank}, uOff: {value: new THREE.Vector2(...LOOK.at)},
    uCloudAmount: {value: LOOK.cloud}, uShadow: {value: LOOK.shadow},
    uTime: {value: 0}, uDrift: {value: LOOK.drift}, uRes: {value: new THREE.Vector2(1,1)},
    uScrim: {value: .34}, uBox: {value: new THREE.Vector4()}, uTitle: {value: 0}
  };
  const lite = tier === "low" || renderer.capabilities.maxTextureSize < 3072;
  const ground = new THREE.Mesh(new THREE.SphereGeometry(1, lite ? 112 : 160, lite ? 64 : 96),
    new THREE.ShaderMaterial({vertexShader:VERT,fragmentShader:LAND,uniforms:u}));
  ground.name = "Blue Marble";
  ball.add(ground);
  let W=1,H=1,job=null,ready=false,last=0,prevLon=NaN,prevShow=-1,prevY=NaN,prevX=NaN;
  const G={lat:0}, a=new THREE.Vector3(), b=new THREE.Vector3();

  async function texture(url,cloud=false) {
    const res=await fetch(url,{priority:"low"});
    if(!res.ok) throw new Error(res.status+" "+url);
    const img=await createImageBitmap(await res.blob(),{
      imageOrientation:"flipY",colorSpaceConversion:"none",premultiplyAlpha:"none"
    });
    const tex=new THREE.Texture(img);
    tex.flipY=false;
    if(cloud){ tex.format=THREE.RedFormat; tex.internalFormat="R8"; tex.wrapT=THREE.MirroredRepeatWrapping; }
    if(cloud || url.pathname.endsWith("1792.webp")) tex.wrapS=THREE.RepeatWrapping;
    tex.minFilter=THREE.LinearMipmapLinearFilter;
    tex.anisotropy=lite ? 1 : Math.min(renderer.capabilities.getMaxAnisotropy(),2);
    tex.needsUpdate=true;
    return tex;
  }
  function load(calm,feed) {
    return job ||= (async()=>{
      const [base,tile,cloud]=await Promise.all([
        texture(new URL("./earth-base-1792.webp",import.meta.url))
          .catch(()=>texture(new URL("prototypes/rise-end/earth/tex/earth-color-2048.webp",OLD))),
        texture(new URL(lite || phone ? "./earth-asia-1536.webp":"./earth-asia-2496.webp",import.meta.url)).catch(()=>null),
        texture(new URL("images/world/clouds-2k.jpg",OLD),true).catch(()=>null)
      ]);
      for(const tex of [base,tile,cloud]) if(tex){ await feed(tex); await calm(); }
      u.uBase.value=base; u.uRegion.value=tile||base; u.uDetail.value=tile?1:0;
      if(cloud) u.uClouds.value=cloud;
      else u.uCloudAmount.value=u.uShadow.value=0;
      ready=true;
    })().catch(e=>{console.warn("地球：",e); job=null;});
  }
  /* 城市的點 */
  const pins = CITY.map(([name, lat, lon, hq]) => { const el = document.createElement("div"); el.className = "en-pin" + (hq ? " is-home" : ""); el.innerHTML = hq ? `<i></i><span>${name} <small>${hq}</small><br><small class="at">25.03° N · 121.56° E</small></span>` : `<i></i><span>${name}</span>`; host.append(el); const c = Math.cos(lat * RAD); return { el, hq, dir: new THREE.Vector3(c * Math.cos(lon * RAD), Math.sin(lat * RAD), -c * Math.sin(lon * RAD)), o: 0, x: -9, y: -9 }; });

  function resize(w,h) {
    W=w; H=h;
    const tall=W<H, compact=tall && W<=760;
    const radius=Math.sqrt(Math.min(W,H*1.8)*H)*(tall?1.25:1.15);
    const cx=W*(tall?.7:.79);
    const cy=compact ? Math.max(.445*H,372)+radius : H*(tall?1.22:1.37);
    G.lat=1.25-(compact ? 4+5*clamp((740-H)/100) : 0);
    cam.position.set(0,0,Math.sqrt(1+Math.pow(H/(2*radius*Math.tan(15*RAD)),2)));
    cam.setViewOffset(W,H,W/2-cx,H/2-cy,W,H);
    cam.updateMatrixWorld();
    su.uAspect.value=W/H;
    su.uGlobe.value.set(cx/W,1-cy/H,radius/H);
    renderer.getDrawingBufferSize(u.uRes.value);
    prevLon=NaN;
  }
  function update({ y, turn=1, show, box }) {
    const now=performance.now(), up=W<H, orbit=up?ORBIT.tall:ORBIT.wide;
    if(!still && last) u.uTime.value+=clamp((now-last)*.001,0,.1);
    last=now;
    // Same angular speed before and after releasing the page.
    const lon=orbit.start-orbit.arc*(turn+y/(H*orbit.screens));
    if(lon===prevLon && show===prevShow && box?.[1]===prevY && box?.[0]===prevX) return;
    prevLon=lon; prevShow=show; prevY=box?.[1]; prevX=box?.[0];
    ball.rotation.set(G.lat*RAD,-Math.PI/2-lon*RAD,0,"XYZ");
    const k=u.uRes.value.y/H;
    if(box) u.uBox.value.set(box[0]*k,box[1]*k,box[2]*k,box[3]*k);
    u.uTitle.value=box ? LOOK.title*show : 0;
      const edge = up ? [10, 87, 82, 84] : [24, 159, 100, 70]; for (const p of pins) { let o = 0, x = p.x, z = p.y; if (show > 0) { a.copy(p.dir).applyQuaternion(ball.quaternion); const f = a.dot(b.copy(cam.position).sub(a).normalize()); if (f > 0) { b.copy(a).project(cam); x = (b.x * .5 + .5) * W; z = (-b.y * .5 + .5) * H; o = show * ss(.04, .22, f) * ss(0, 40, x - edge[0]) * ss(0, up ? 23 : 40, W - edge[1] - x) * ss(0, 30, z - edge[2]) * ss(0, 30, H - edge[3] - z); if(o && box) o *= ss(0, 26, Math.max(box[0] - x - (p.hq ? 200 : 110), x - 8 - box[2], box[1] - z - 14, z - 14 - box[3])); } }
        if (o < .01) o = 0; if (Math.abs(o - p.o) > .004 || o > 0 && Math.abs(x - p.x) + Math.abs(z - p.y) > .15) { p.el.style.opacity = o.toFixed(3); if (o) p.el.style.transform = `translate3d(${x.toFixed(1)}px,${z.toFixed(1)}px,0)`; p.o = o; p.x = x; p.y = z; } } }

  return {
    load, get ready(){return ready;}, scene, cam, u, sky, look: LOOK,
    deck(t){if(t)u.uDeck.value=t;},resize,update,
    below(){u.uTime.value=0; last=0;},
    hide(){prevShow=-1; for(const p of pins) if(p.o){p.el.style.opacity="0";p.o=0;}},
    draw(){renderer.render(scene,cam);}
  };
}
