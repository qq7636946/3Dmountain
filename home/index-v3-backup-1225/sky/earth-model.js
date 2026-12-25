import{GRADE_GLSL}from"../../versions/rise-smooth-20261215/js/finnovation-grade.js?v=eb26a41a84";export const EARTH_CREDIT=Object.freeze({title:"Earth",author:"savounited",authorUrl:"https://sketchfab.com/savounited",source:"https://sketchfab.com/3d-models/earth-d92f80d62d0641969d120d6947db5601",license:"CC BY 4.0",licenseUrl:"http://creativecommons.org/licenses/by/4.0/",text:'This work is based on "Earth" (https://sketchfab.com/3d-models/earth-d92f80d62d0641969d120d6947db5601) by savounited (https://sketchfab.com/savounited) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)'});/* H13 phone (?phoneLate=0 = before): the phone gets the 2048 maps (compressed: no more GPU memory than the 1024 pictures had) and the desktop's light */const H13_LATE=(()=>{try{return document.documentElement.hasAttribute("data-phone-pics-on")&&new URLSearchParams(location.search).get("phoneLate")!=="0"}catch{return!1}})();/* H12 earth (2026-12-22): sun glint, a little more relief, cloud shadows, clean pole, thin atmosphere limb; ?h12earth=0 = as before */const H12_EARTH=(()=>{try{return document.documentElement.hasAttribute("data-home12")&&(H13_LATE||!matchMedia("(max-width: 720px), (pointer: coarse)").matches)&&new URLSearchParams(location.search).get("h12earth")!=="0"}catch{return!1}})(),/* H13 earth (?h13earth=0): the region's surface with today's relief light baked in (it was the same number in every frame) and stored as colour ratio + sqrt(luminance):
 no colour blocks in the dark sea, one read instead of four, no height map. EARTH_H13 (the decode) is set only when that very file has loaded. */H13_EARTH=H12_EARTH&&(document.documentElement.hasAttribute("data-h13")&&new URLSearchParams(location.search).get("h13earth")!=="0"),VER="g9-relief01-w84",GEN={file:"tex/earth-gen-eastasia",lon:[85,155],lat:[-20,50],feather:.05},TONE={file:"tex/earth-tone-lut.png",mix:0},RELIEF={file:"tex/earth-gen-eastasia-h",strength:H12_EARTH?.2:.1,k:18},file=name=>new URL("../../versions/rise-smooth-20261215/prototypes/rise-end/earth/"+name+"?v="+VER,import.meta.url).href,GLINT=.15,VERTEX=`
varying vec2 vUv;
varying vec3 vNormalW;
varying vec3 vPosW;
${H13_EARTH?"#ifndef EARTH_H13\nvarying vec3 vEastW;\n#endif":"varying vec3 vEastW;"}
void main() {
  vUv = uv;
${H13_EARTH?"#ifndef EARTH_H13\n":""}  vec3 east = vec3(position.z, 0.0, -position.x);   // d(position)/d(lon) on the unit sphere (zero at the poles)
  vEastW = mat3(modelMatrix) * (dot(east, east) > 1e-10 ? normalize(east) : vec3(1.0, 0.0, 0.0));
${H13_EARTH?"#endif\n":""}  vec4 wp = modelMatrix * vec4(position, 1.0);
  vPosW = wp.xyz;
  vNormalW = normalize(mat3(modelMatrix) * position);   // a unit sphere: the normal is the position
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`,FRAGMENT=`
uniform sampler2D uEarthMap, uClouds, uGrain;
#ifdef EARTH_ROI
uniform sampler2D uRoi;
uniform vec4 uRoiRect;
#endif
#ifdef EARTH_GEN
uniform sampler2D uGen;
uniform vec4 uGenRect;
uniform float uGenFeather;
#endif
#ifdef EARTH_TONE
uniform sampler2D uTone;
uniform float uToneMix;
vec3 earthTone(vec3 c) {   // 32\xB3 lookup: blue picks two slices, red/green bilinear inside each
  c = clamp(c, 0.0, 1.0);
  float bs = c.b * 31.0, b0 = floor(bs), b1 = min(b0 + 1.0, 31.0);
  vec2 rg = vec2((c.r * 31.0 + 0.5) / 1024.0, (c.g * 31.0 + 0.5) / 32.0);
  return mix(texture2D(uTone, vec2(rg.x + b0 / 32.0, rg.y)).rgb, texture2D(uTone, vec2(rg.x + b1 / 32.0, rg.y)).rgb, bs - b0);
}
#endif
#ifdef EARTH_RELIEF
uniform sampler2D uGenH;
uniform float uRelief, uReliefK;
uniform vec2 uGenTexel;
#endif
uniform vec3 uOcean, uOceanHi, uLand, uLandHi, uIce, uCloud, uRim, uSun, uSunSea;
uniform float uTime, uDim, uCloudAmount, uScrim, uSunEnergy, uCloudsLive, uGlint;
uniform vec2 uRes;
varying vec2 vUv;
varying vec3 vNormalW;
varying vec3 vPosW;
${H13_EARTH?"#ifndef EARTH_H13\nvarying vec3 vEastW;\n#endif":"varying vec3 vEastW;"}
${GRADE_GLSL}
void main() {
#ifdef EARTH_NATURAL
  vec3 N = normalize(vNormalW), V = normalize(cameraPosition - vPosW);
  float soft = 1.7 * smoothstep(0.50, 0.10, dot(N, V));
  vec3 col = texture2D(uEarthMap, vUv, soft).rgb;
  col = mix(col, vec3(0.30, 0.50, 0.78) * dot(col, vec3(0.2, 0.5, 0.45)), 0.85 * smoothstep(0.02, 0.14, col.b - max(col.r, col.g)));   // SKY v3: the sea outside the client's picture takes that picture's deep blue (it was a royal blue)
#ifdef EARTH_GEN
  // GEN: the generated East Asia surface inside its rectangle, feathered into the model's map
  vec2 guv = (vUv - uGenRect.xy) / (uGenRect.zw - uGenRect.xy);
  float gedge = min(min(guv.x, 1.0 - guv.x), min(guv.y, 1.0 - guv.y));
  float inGen = smoothstep(0.0, uGenFeather, gedge);
  vec2 huv = vec2(clamp(guv.x, 0.0, 1.0), 1.0 - clamp(guv.y, 0.0, 1.0));
${H12_EARTH?`  if (inGen > 0.0) {   /* H12: the sea of the region melts into the ocean over some 17 degrees (it ended in a straight line east of Japan); land keeps its own short blend */
${H13_EARTH?`#ifdef EARTH_H13
    vec4 h13G = texture2D(uGen, huv, soft);
    vec3 h12G = min(h13G.rgb * 2.0 * h13G.a * h13G.a, 1.0);
#else
    vec3 h12G = texture2D(uGen, huv).rgb;
#endif
`:"    vec3 h12G = texture2D(uGen, huv).rgb;\n"}    float h12Mx = max(h12G.r, max(h12G.g, h12G.b));
    float h12Sea = smoothstep(0.0, 0.05, h12G.b - h12G.r) * (1.0 - smoothstep(0.0, 0.05, h12G.g - h12G.b)) * smoothstep(0.15, 0.32, (h12Mx - min(h12G.r, min(h12G.g, h12G.b))) / max(h12Mx, 0.001));
    col = mix(col, h12G, mix(inGen, smoothstep(0.0, 0.25, gedge), h12Sea));
  }`:"  if (inGen > 0.0) col = mix(col, texture2D(uGen, huv).rgb, inGen);"}
#endif
  float mx = max(col.r, max(col.g, col.b));
  float water = smoothstep(0.0, 0.06, col.b - max(col.r, col.g)) * smoothstep(0.2, 0.35, (mx - min(col.r, min(col.g, col.b))) / max(mx, 0.001));
  // SKY v3: grain of the ground and of the swell, one tile (red: rock and forest, green: slope of the water, blue: its crests), only where the camera is near
  vec2 gq = vec2(vUv.x * 360.0 * 0.90, vUv.y * 180.0);
  float px = fwidth(vUv.y) * 180.0 * 36.6;                     // how many tile pixels lie under one screen pixel
  float near = 1.0 - smoothstep(1.6, 4.2, px);
  vec3 gr = texture2D(uGrain, gq * vec2(1.0, 1.0) / 14.0).rgb - 0.5;
  float dry = 1.0 - water, deepSea = water;
  col = mix(col, col * vec3(0.66, 1.00, 1.06) + vec3(0.0, 0.005, 0.010), water * (1.0 - smoothstep(0.04, 0.16, col.g - col.r)));   // 2026-12-25 海由偏紫改為深藍
  col *= 1.0 + gr.r * 0.42 * near * dry;
#ifdef EARTH_TONE
  col = mix(col, earthTone(col), uToneMix);
#endif
#if defined(EARTH_GEN) && defined(EARTH_RELIEF)
  // RELIEF: the region's height \u2192 a tilted normal, lit from the north-west (alt. \u2248 33\xB0) against the smooth sphere's own normal
  if (inGen > 0.0) {
    float h0 = texture2D(uGenH, huv).r;
    float hE = texture2D(uGenH, huv + vec2(uGenTexel.x, 0.0)).r;
    float hN = texture2D(uGenH, huv - vec2(0.0, uGenTexel.y)).r;   // row 0 is the north edge
    vec3 N0 = normalize(vNormalW);
    vec3 E = normalize(vEastW - N0 * dot(vEastW, N0)), Nn = cross(N0, E);
    vec3 Np = normalize(N0 - uReliefK * ((hE - h0) * E + (hN - h0) * Nn));
    vec3 Lr = normalize(-0.6 * E + 0.6 * Nn + 0.55 * N0);
    float relief = clamp(dot(Np, Lr) / dot(N0, Lr), 0.35, 1.7);
    float day = smoothstep(-0.1, 0.3, dot(N0, uSun));
    col *= mix(1.0, relief, 0.8 * min(uRelief, 1.0) * inGen * day);
    if (uRelief > 1.0) col *= mix(1.0, relief, 0.5 * (uRelief - 1.0) * inGen * day);
  }
#endif
#else
  float t = texture2D(uEarthMap, vUv).r;
#ifdef EARTH_ROI
  // ?earthRoi=1: the old globe's full-resolution Asia tone (images/world/earth-asia.jpg) inside its region, feathered as the old shader does
  vec2 ruv = (vUv - uRoiRect.xy) / (uRoiRect.zw - uRoiRect.xy);
  float redge = min(min(ruv.x, 1.0 - ruv.x), min(ruv.y, 1.0 - ruv.y));
  float inRoi = smoothstep(0.0, 0.025, redge);
  if (inRoi > 0.0) t = mix(t, texture2D(uRoi, clamp(ruv, 0.0, 1.0)).r, inRoi);
#endif
  // COAST: the old map's line (.2\u2013.33) where it is small on screen; drawn up close (the model's map has a quarter of the old Asia map's
  // texels) it closes to about one pixel around the mid-tone .265 instead of a soft 4\u20136 px band
  float cw = clamp(fwidth(t) * 0.9, 0.006, 0.065);
  float water = 1.0 - smoothstep(0.265 - cw, 0.265 + cw, t);
  // the sea: the palette's ocean, flat. The model's open sea is one flat colour (no sea-floor relief like the old map's), and any ramp
  // toward uOceanHi would light up the coast's in-between values as a pale fringe around every island (tried: lab shots G-wip-*)
  vec3 sea = uOcean;
  vec3 land = mix(uLand, uLandHi, smoothstep(0.42, 0.82, t));
  land = mix(land, uIce, smoothstep(0.86, 0.96, t));
  vec3 col = mix(land, sea, water);
#endif
  vec2 cuv = vUv + vec2(uTime * 0.0011, 0.0);
  float cloud = texture2D(uClouds, cuv).r * uCloudsLive * uCloudAmount;
${H12_EARTH?`  float h12Pole = smoothstep(0.905, 0.965, vUv.y);   /* H12: the maps pinch into white spokes at the north pole: plain ice there instead */
  col = mix(col, vec3(0.70, 0.77, 0.83), h12Pole);
  cloud *= 1.0 - h12Pole;
  /* SKY v3: close to the camera the cloud map is stretched four times: there the globe is clear; far away its clouds stay, with their shadow */
  float mag = smoothstep(1.0, 2.6, 1.0 / max(fwidth(vUv.y) * float(textureSize(uClouds, 0).y), 0.0001));
  cloud *= 1.0 - mag;
  if (cloud > 0.004) { float shade = texture2D(uClouds, cuv + vec2(0.0034, -0.0028)).r * uCloudsLive * uCloudAmount * (1.0 - mag); col *= 1.0 - max(shade - cloud * 0.35, 0.0) * 0.46 * (1.0 - h12Pole); }
`:`  /* 2026-12-25 手機：字的位置光線較暗、雲較薄，雲下有柔影 */
  float wy = gl_FragCoord.y / uRes.y;
  float calm = smoothstep(0.24, 0.42, wy) * (1.0 - smoothstep(0.52, 0.66, wy)) * min(uScrim * 2.94, 1.0);
  cloud *= cloud * 1.15 * (1.0 - 0.72 * calm);
  if (cloud > 0.004) { float shade = texture2D(uClouds, cuv + vec2(0.0034, -0.0028)).r * uCloudsLive * uCloudAmount; col *= 1.0 - max(shade - cloud * 0.35, 0.0) * 0.40; }
  col *= 1.0 - 0.40 * calm;
`}  col = mix(col, uCloud, cloud * 0.86);
  float sunDot = dot(N, uSun);
  float lit = smoothstep(-0.45, 0.75, sunDot) * 0.72 * uSunEnergy + mix(0.24, 0.34, uSunEnergy);
  col *= lit;
  // SKY v3 GLINT: the sun lies on the sea in one broad cool pool, broken by the swell
  float hd = max(dot(N, uSunSea), 0.0);
  float path = pow(hd, 9.0) * 0.46 + pow(hd, 42.0) * 0.54;   // 2026-12-25 海面反光更寬更柔
  float swell = 1.0 + (gr.g * 0.62 + gr.b * 0.55) * near;
  col += vec3(0.737, 0.851, 0.918) * path * max(swell, 0.0) * water * (1.0 - cloud) * uGlint;
  float facing = max(dot(N, V), 0.0);
${H12_EARTH?`  /* H12: the air thickens only near the edge, blue first, so the land stays clear almost to the limb */
  float h12Air = 1.0 - facing;
  float h12Day = smoothstep(-0.35, 0.45, sunDot);
  col = mix(col, vec3(0.36, 0.60, 0.88) * mix(0.55, 1.0, h12Day), pow(h12Air, 3.6) * mix(0.18, 0.40, uSunEnergy));
  col = mix(col, uRim, pow(h12Air, 11.0) * mix(0.16, 0.34, uSunEnergy) * mix(0.35, 1.0, h12Day));
`:"  float air = 1.0 - facing;   /* 2026-12-25 空氣只在邊緣，先藍後白 */\n  col = mix(col, vec3(0.36, 0.60, 0.88), pow(air, 3.6) * mix(0.16, 0.34, uSunEnergy));\n  col = mix(col, uRim, pow(air, 11.0) * mix(0.14, 0.30, uSunEnergy));\n"}  col = fiGrade(col);
  col *= 1.0 - uScrim * (1.0 - smoothstep(0.0, 0.62, gl_FragCoord.y / uRes.y));
  col *= 1.0 - uDim;
  gl_FragColor = vec4(col, 1.0);
}
`,H12_HALO_VERTEX=`
varying vec3 vN;
varying vec3 vP;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vP = wp.xyz;
  vN = normalize(mat3(modelMatrix) * position);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`,H12_HALO_R=1.075,H12_HALO_FRAGMENT=`
uniform vec3 uRim, uSun;
uniform float uDim, uSunEnergy;
varying vec3 vN;
varying vec3 vP;
${GRADE_GLSL}
void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP);
  float d = dot(N, V);
  float alt = max(${(1.075).toFixed(3)} * sqrt(max(1.0 - d * d, 0.0)) - 1.0, 0.0);      // height above the ground on this ray, in planet radii
  float top = 1.0 - smoothstep(0.030, 0.072, alt);
  float day = mix(0.30, 1.0, smoothstep(-0.35, 0.95, dot(N, vec3(-0.62, 0.70, 0.35))));   // 2026-12-25 細亮線加長而柔的藍色漸層，向陽側較亮
  vec3 c = uRim * exp(-alt / 0.0012) * 0.66 + vec3(0.24, 0.52, 0.88) * exp(-alt / 0.0052) * 0.30 + vec3(0.12, 0.30, 0.52) * exp(-alt / 0.0200) * 0.30;
  c = fiGrade(c * top * day * mix(0.6, 1.0, uSunEnergy) * (1.0 - min(uDim * 1.7, 0.62)));
  gl_FragColor = vec4(c, max(c.r, max(c.g, c.b)));
}
`;function parseGeometry(buffer){const head=new DataView(buffer,0,16);if(String.fromCharCode(head.getUint8(0),head.getUint8(1),head.getUint8(2),head.getUint8(3))!=="EGO1")throw new Error("earth-geo.bin: bad header");const n=head.getUint32(4,!0),m=head.getUint32(8,!0),uv16=new Uint16Array(buffer,16,n*2),index=new Uint16Array(buffer,16+n*4,m),uv=new Float32Array(n*2);for(let i=0;i<n*2;i++)uv[i]=uv16[i]/65535;return{uv,index:Array.from(index)}}function subdivide({uv,index}){const out=Array.from(uv),tris=[],mids=new Map,mid=(a,b)=>{const k=a<b?a*65536+b:b*65536+a;let v=mids.get(k);return v===void 0&&(v=out.length/2,out.push((uv[a*2]+uv[b*2])/2,(uv[a*2+1]+uv[b*2+1])/2),mids.set(k,v)),v};for(let i=0;i<index.length;i+=3){const a=index[i],b=index[i+1],c=index[i+2],ab=mid(a,b),bc=mid(b,c),ca=mid(c,a);tris.push(a,ab,ca,ab,b,bc,ca,bc,c,ab,bc,ca)}return{uv:new Float32Array(out),index:tris}}/* H12: the model's mesh has holes between its pole triangles (white and grey spokes on the news globe): a closed cap just under them */
function h12Cap({uv,index}){const base=uv.length/2,U=64,R=6,out=Array.from(uv),tris=Array.from(index);for(let r=0;r<=R;r++)for(let i=0;i<=U;i++)out.push(i/U,.92+.08*r/R);for(let r=0;r<R;r++)for(let i=0;i<U;i++){const a=base+r*(U+1)+i,b=a+U+1;tris.push(b,a,a+1,b,a+1,b+1)}return{uv:new Float32Array(out),index:tris,cap:base}}function makeGeometry(THREE,{uv,index,cap=1/0}){const n=uv.length/2,pos=new Float32Array(n*3);for(let i=0;i<n;i++){const lon=uv[i*2]*2*Math.PI-Math.PI,lat=(uv[i*2+1]-.5)*Math.PI,c=Math.cos(lat);pos[i*3]=c*Math.cos(lon),pos[i*3+1]=Math.sin(lat),pos[i*3+2]=-c*Math.sin(lon);if(i>=cap)pos[i*3]*=.998,pos[i*3+1]*=.998,pos[i*3+2]*=.998}const g=new THREE.BufferGeometry;return g.setAttribute("position",new THREE.BufferAttribute(pos,3)),g.setAttribute("uv",new THREE.BufferAttribute(uv,2)),g.setIndex(n>65535?new THREE.Uint32BufferAttribute(index,1):new THREE.Uint16BufferAttribute(index,1)),g.boundingSphere=new THREE.Sphere(new THREE.Vector3,1),g.boundingBox=new THREE.Box3(new THREE.Vector3(-1,-1,-1),new THREE.Vector3(1,1,1)),g}async function fetchOk(url,signal){const r=await fetch(url,{signal});if(!r.ok)throw new Error(url+": "+r.status);return r}async function loadPicture(url,signal){const blob=await(await fetchOk(url,signal)).blob();if(typeof createImageBitmap=="function")try{return await createImageBitmap(blob,{premultiplyAlpha:"none",colorSpaceConversion:"none"})}catch{}const img=new Image,src=URL.createObjectURL(blob);try{return img.src=src,await img.decode(),img}finally{setTimeout(()=>URL.revokeObjectURL(src),0)}}let ktx2Shared=null;function ktx2Loader(renderer){return ktx2Shared||=import("three/addons/loaders/KTX2Loader.js").then(({KTX2Loader})=>{const loader=new KTX2Loader().setTranscoderPath(new URL("../../versions/rise-smooth-20261215/vendor/three@0.170.0/examples/jsm/libs/basis/",import.meta.url).href).setWorkerLimit(1).detectSupport(renderer),c=loader.workerConfig||{};if(!(c.astcSupported||c.bptcSupported||c.etc2Supported))throw new Error("no ASTC / BC7 / ETC2");return loader}),ktx2Shared}/* H13 phone: the addresses the model itself will ask for, for the early fetch in why-sea.js (its own list carries another ?v=, so the files came down twice) */export const phoneFiles=()=>["earth-geo.bin","tex/earth-color-2048-an3.ktx2",GEN.file+"-2048-h13.ktx2"].map(file);export async function createEarthModel({THREE,renderer,uniforms,quality="high",look="graded"}={}){let q;try{q=new URLSearchParams(location.search)}catch{q=new URLSearchParams}const O11C1=document.documentElement.hasAttribute("data-opt1211c")&&q.get("opt1211c")!=="0"&&q.get("o11c1")!=="0";if(q.get("earthModel")==="0"||!THREE||!renderer||!uniforms)return null;look=/^(graded|natural)$/.test(q.get("earthLook")||"")?q.get("earthLook"):"natural",quality=/^(high|medium|low|phone)$/.test(q.get("earthQ")||"")?q.get("earthQ"):/^(high|medium|low|phone)$/.test(quality)?quality:"high";const glint=Number.isFinite(parseFloat(q.get("earthGlint")))?Math.min(1,Math.max(0,parseFloat(q.get("earthGlint")))):GLINT,h13Fine=H13_LATE&&quality==="phone"&&document.documentElement.hasAttribute("data-an-tex"),size=quality==="high"||quality==="medium"||h13Fine?2048:1024,fmt=q.get("earthFmt"),wantRoi=look==="graded"&&q.get("earthRoi")==="1"&&!!uniforms.uRoiRect,wantKtx2=look==="natural"&&fmt!=="webp"&&(fmt==="ktx2"||quality==="phone"&&!h13Fine),anTex=typeof document=="object"&&document.documentElement.hasAttribute("data-an-tex")&&fmt!=="webp",anMap=anTex&&!wantKtx2&&look==="natural"&&size===2048,AN3=anTex&&document.documentElement.hasAttribute("data-an3")&&new URLSearchParams(location.search).get("anImg")!=="0"?"-an3":"-an",abort=typeof AbortController=="function"?new AbortController:null,made=[];let timer=0;const work=(async()=>{const t0=performance.now(),geoP=fetchOk(file("earth-geo.bin"),abort?.signal).then(r=>r.arrayBuffer());let map=null,mapFile="";if(wantKtx2||anMap)try{mapFile=anMap?`tex/earth-color-${size}${AN3}.ktx2`:`tex/earth-color-${size}-e.ktx2`,map=await(await ktx2Loader(renderer)).loadAsync(file(mapFile)),map.generateMipmaps=!1}catch(error){map=null,console.warn("Earth model: KTX2 unavailable, WebP instead",error?.message||error)}if(!map){mapFile=look==="natural"?`tex/earth-color-${size}.webp`:`tex/earth-tone-${size}.webp`;const picture=await loadPicture(file(mapFile),abort?.signal);map=new THREE.Texture(picture),look==="graded"&&(map.format=THREE.RedFormat,map.internalFormat="R8"),map.generateMipmaps=!0}made.push(map),map.flipY=!1,map.colorSpace=THREE.NoColorSpace,map.wrapS=THREE.RepeatWrapping,map.wrapT=THREE.ClampToEdgeWrapping,map.minFilter=THREE.LinearMipmapLinearFilter,map.magFilter=THREE.LinearFilter,map.anisotropy=Math.min(quality==="phone"||quality==="low"?4:8,renderer.capabilities?.getMaxAnisotropy?.()||4),map.needsUpdate=!0;let gen=null,genFile="",h13B=!1;if(look==="natural"&&q.get("earthGen")!=="0")try{if(H13_EARTH&&AN3==="-an3"&&(quality!=="phone"||h13Fine)&&quality!=="low"&&!q.has("earthRelief")&&!q.has("earthTone"))try{gen=await(await ktx2Loader(renderer)).loadAsync(file(GEN.file+"-2048-h13.ktx2")),h13B=!0}catch(error){gen=null,console.warn("Earth model: baked surface unavailable, the plain one instead",error?.message||error)}if(genFile=h13B?`${GEN.file}-2048-h13.ktx2`:`${GEN.file}-${quality==="phone"||quality==="low"?1024:2048}.webp`,!h13B&&anTex&&quality!=="phone"&&quality!=="low")try{gen=await(await ktx2Loader(renderer)).loadAsync(file(genFile.replace(/\.webp$/,AN3+".ktx2"))),genFile=genFile.replace(/\.webp$/,AN3+".ktx2")}catch(error){gen=null,console.warn("Earth model: KTX2 surface unavailable, WebP instead",error?.message||error)}gen||(gen=new THREE.Texture(await loadPicture(file(genFile),abort?.signal))),gen.flipY=!1,gen.colorSpace=THREE.NoColorSpace,gen.wrapS=gen.wrapT=THREE.ClampToEdgeWrapping,gen.generateMipmaps=!gen.isCompressedTexture,gen.minFilter=THREE.LinearMipmapLinearFilter,gen.magFilter=THREE.LinearFilter,gen.anisotropy=map.anisotropy,gen.needsUpdate=!0,made.push(gen)}catch(error){gen=null,console.warn("Earth model: generated surface unavailable, the model map alone",error?.message||error)}const num=(k,d,hi)=>{const v=parseFloat(q.get(k));return Number.isFinite(v)?Math.min(hi,Math.max(0,v)):d},toneMix=num("earthTone",TONE.mix,1),reliefAmt=num("earthRelief",RELIEF.strength,3);let tone=null;if(look==="natural"&&toneMix>0)try{tone=new THREE.Texture(await loadPicture(file(TONE.file),abort?.signal)),tone.flipY=!1,tone.colorSpace=THREE.NoColorSpace,tone.generateMipmaps=!1,tone.minFilter=tone.magFilter=THREE.LinearFilter,tone.wrapS=tone.wrapT=THREE.ClampToEdgeWrapping,tone.needsUpdate=!0,made.push(tone)}catch(error){tone=null,console.warn("Earth model: tone lookup unavailable, the maps as they are",error?.message||error)}let height=null,heightFile="";if(gen&&!h13B&&reliefAmt>0)try{heightFile=`${RELIEF.file}-${gen.image.width>=2048?2048:1024}.webp`,height=new THREE.Texture(await loadPicture(file(heightFile),abort?.signal)),anTex&&(height.format=THREE.RedFormat,height.internalFormat="R8"),height.flipY=!1,height.colorSpace=THREE.NoColorSpace,height.wrapS=height.wrapT=THREE.ClampToEdgeWrapping,height.generateMipmaps=!0,height.minFilter=THREE.LinearMipmapLinearFilter,height.magFilter=THREE.LinearFilter,height.anisotropy=map.anisotropy,height.needsUpdate=!0,made.push(height)}catch(error){height=null,console.warn("Earth model: relief unavailable, flat light",error?.message||error)}let grain=null;{const im=await loadPicture(new URL("grain.webp?v=244e3fb0",import.meta.url).href,abort?.signal).catch(()=>null);grain=im?new THREE.Texture(im):new THREE.DataTexture(new Uint8Array([128,128,128,255]),1,1);grain.flipY=!1;grain.colorSpace=THREE.NoColorSpace;grain.wrapS=grain.wrapT=THREE.RepeatWrapping;grain.generateMipmaps=!0;grain.minFilter=THREE.LinearMipmapLinearFilter;grain.anisotropy=map.anisotropy;grain.needsUpdate=!0;made.push(grain)}let roi=null;if(wantRoi)if(uniforms.uRoiReady?.value>0&&uniforms.uRoi?.value?.image?.width>1)roi=uniforms.uRoi.value;else try{const small=Math.min(screen.width,screen.height)<700,blob=await(await fetchOk(new URL("../../versions/rise-smooth-20261215/images/world/"+(small?"earth-asia-m.jpg":"earth-asia.jpg"),import.meta.url).href,abort?.signal)).blob();roi=new THREE.Texture(await createImageBitmap(blob,{imageOrientation:"flipY",premultiplyAlpha:"none",colorSpaceConversion:"none"})),roi.flipY=!1,roi.format=THREE.RedFormat,roi.internalFormat="R8",roi.colorSpace=THREE.NoColorSpace,roi.generateMipmaps=!0,roi.minFilter=THREE.LinearMipmapLinearFilter,roi.anisotropy=map.anisotropy,roi.needsUpdate=!0,made.push(roi),roi.userData.ours=!0}catch(error){roi=null,console.warn("Earth model: Asia picture unavailable, the model map alone",error?.message||error)}let mesh=parseGeometry(await geoP);quality==="high"&&(mesh=subdivide(mesh));/* H13 phone: in three short tasks instead of one long one */H13_LATE&&await new Promise(r=>setTimeout(r,12));H12_EARTH&&(mesh=h12Cap(mesh));H13_LATE&&await new Promise(r=>setTimeout(r,12));const geometry=makeGeometry(THREE,mesh);made.push(geometry);const cloudsLive={value:0},material=new THREE.ShaderMaterial({name:"rise-end-earth-"+look,vertexShader:VERTEX,fragmentShader:FRAGMENT,defines:look==="natural"?{EARTH_NATURAL:1,...gen?{EARTH_GEN:1}:{},...h13B?{EARTH_H13:1}:{},...tone?{EARTH_TONE:1}:{},...height?{EARTH_RELIEF:1}:{}}:roi?{EARTH_ROI:1}:{},uniforms:{uClouds:uniforms.uClouds,uSun:uniforms.uSun,uTime:uniforms.uTime,uSunEnergy:uniforms.uSunEnergy,uDim:uniforms.uDim,uCloudAmount:uniforms.uCloudAmount,uScrim:uniforms.uScrim,uRes:uniforms.uRes,uGrade:uniforms.uGrade,uOcean:uniforms.uOcean,uOceanHi:uniforms.uOceanHi,uLand:uniforms.uLand,uLandHi:uniforms.uLandHi,uIce:uniforms.uIce,uCloud:uniforms.uCloud,uRim:uniforms.uRim,uEarthMap:{value:map},uCloudsLive:cloudsLive,uGlint:{value:glint},uSunSea:{value:new THREE.Vector3(-.02,.56,.83).normalize()},uGrain:{value:grain},...roi?{uRoi:{value:roi},uRoiRect:uniforms.uRoiRect}:{},...gen?{uGen:{value:gen},uGenFeather:{value:GEN.feather},uGenRect:{value:new THREE.Vector4((GEN.lon[0]+180)/360,GEN.lat[0]/180+.5,(GEN.lon[1]+180)/360,GEN.lat[1]/180+.5)}}:{},...tone?{uTone:{value:tone},uToneMix:{value:toneMix}}:{},...height?{uGenH:{value:height},uRelief:{value:reliefAmt},uReliefK:{value:RELIEF.k*height.image.width/2048},uGenTexel:{value:new THREE.Vector2(1/height.image.width,1/height.image.height)}}:{}}});for(const[k,v]of Object.entries(material.uniforms))if(!v)throw new Error("uniform "+k+" missing from the old globe");made.push(material);const object=new THREE.Mesh(geometry,material);object.name="rise-end-earth",object.renderOrder=1;let h12Halo=null;H12_EARTH&&(h12Halo=new THREE.Mesh(new THREE.SphereGeometry(H12_HALO_R,quality==="phone"?48:96,quality==="phone"?32:64),new THREE.ShaderMaterial({name:"rise-end-earth-limb",vertexShader:H12_HALO_VERTEX,fragmentShader:H12_HALO_FRAGMENT,side:THREE.BackSide,transparent:!0,depthWrite:!1,premultipliedAlpha:!0,blending:THREE.AdditiveBlending,uniforms:{uRim:uniforms.uRim,uSun:uniforms.uSun,uDim:uniforms.uDim,uSunEnergy:uniforms.uSunEnergy,uGrade:uniforms.uGrade}})),h12Halo.name="rise-end-earth-limb",h12Halo.renderOrder=2,object.add(h12Halo),made.push(h12Halo.geometry,h12Halo.material));const sA=new THREE.Vector3,sB=new THREE.Vector3,sC=new THREE.Vector3;object.onBeforeRender=(_r,_s,cam)=>{/* SKY v3: the pool of sun on the sea stands at one place of the frame (x .77, y .46): the normal of the globe there */if(cam?.isCamera){sA.set(quality==="phone"?.2:.54,quality==="phone"?.36:.08,-1).unproject(cam);sB.set(quality==="phone"?.2:.54,quality==="phone"?.36:.08,1).unproject(cam).sub(sA).normalize();sC.setFromMatrixPosition(object.matrixWorld);const R=object.matrixWorld.getMaxScaleOnAxis();sA.sub(sC);const b=sA.dot(sB),d=b*b-(sA.lengthSq()-R*R);sA.addScaledVector(sB,d>0?-b-Math.sqrt(d):-b).normalize();material.uniforms.uSunSea.value.copy(sA)}const img=uniforms.uClouds.value?.image;cloudsLive.value=img&&(img.width||0)>1?1:0};const info={look,quality,oldMap:!!roi,map:mapFile+(roi?" + Asia picture (?earthRoi=1)":"")+(gen?" + "+genFile:"")+(height?" + "+heightFile:""),tone:tone?toneMix:0,relief:height?reliefAmt:0,triangles:mesh.index.length/3,vertices:mesh.uv.length/2,glint,ms:0};Object.defineProperty(info,"uniforms",{value:material.uniforms}),info.ms=Math.round(performance.now()-t0);let disposed=!1;return{object,ownHalo:!!h12Halo,info,compile(r=renderer,camera){if(disposed)return Promise.resolve();r.initTexture?.(map),r.initTexture?.(grain),roi?.userData.ours&&r.initTexture?.(roi),gen&&r.initTexture?.(gen),tone&&r.initTexture?.(tone),height&&r.initTexture?.(height);let target=object;for(;target.parent;)target=target.parent;const scene=new THREE.Scene,stand=new THREE.Mesh(geometry,material);scene.add(stand),h12Halo&&scene.add(new THREE.Mesh(h12Halo.geometry,h12Halo.material));const cam=camera||new THREE.PerspectiveCamera(30,1,.05,20),done=()=>{scene.remove(stand)},warmDraw=()=>{if(!O11C1||disposed)return;const rt=new THREE.WebGLRenderTarget(2,2,{depthBuffer:!0}),prevRT=r.getRenderTarget(),prevTM=r.toneMapping,warmCam=new THREE.PerspectiveCamera(30,1,.05,20);warmCam.position.set(0,0,3),warmCam.lookAt(0,0,0),stand.frustumCulled=!1;try{r.setRenderTarget(rt),r.render(scene,warmCam)}catch{}finally{r.setRenderTarget(prevRT),r.toneMapping=prevTM,rt.dispose()}};try{return(r.compileAsync?r.compileAsync(scene,cam,target.isScene?target:null):Promise.resolve(r.compile(scene,cam,target.isScene?target:null))).then(()=>{try{warmDraw()}finally{done()}},done)}catch{return done(),Promise.resolve()}},dispose(){if(!disposed){disposed=!0,object.removeFromParent?.(),h12Halo&&(h12Halo.geometry.dispose(),h12Halo.material.dispose()),geometry.dispose(),material.dispose(),map.image?.close?.(),map.dispose();for(const t of[gen,tone,height,grain])t&&(t.image?.close?.(),t.dispose());roi?.userData.ours&&(roi.image?.close?.(),roi.dispose())}}}})(),timeout=new Promise(resolve=>{timer=setTimeout(()=>resolve("timeout"),25e3)});try{const earth=await Promise.race([work,timeout]);if(earth==="timeout")throw new Error("timed out after 25 s");return earth}catch(error){console.warn("Earth model unavailable, the old globe stays:",error?.message||error),abort?.abort(),work.then(e=>e?.dispose?.(),()=>{});for(const m of made)try{m.image?.close?.(),m.dispose?.()}catch{}return null}finally{clearTimeout(timer)}}