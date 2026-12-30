/* 海和河共用的水(和 index3 同一套,2026-12-29) */
import * as THREE from "three";
import { both } from "./light.js";
import { seaPalette } from "./look.js";

/* 海和河共用的水：同一種顏色、同一種反光，河口才接得起來（2026-12-26）
   用法：shader 裡先放 LIGHT（core/light.js）再放 WATER，uniforms 展開 ...U, ...WU。
   這裡的顏色全部是「線性光」：進來的畫面顏色先平方，最後 waterOut() 開根號、加空氣。
   v＝水面的粗糙度（看不清楚的小波浪有多斜，斜率平方的平均值）：近處約 .004，遠處約 .02，靜的河 .002 */
const v3 = (r, g, b) => new THREE.Vector3(r, g, b);
const WU = {
  uDeep: both(v3(.009, .056, .075), v3(.0065, .050, .084)),    /* 深水 */
  uShoal: both(v3(.062, .251, .213), v3(.038, .200, .229)),   /* 淺水：亮一點的藍，只帶一點青 */
  uFoamC: { value: v3(.62, .70, .77) },         /* 曬到太陽的白沫（陰影裡約乘 .4） */
  uSunC: both(v3(1.0, .90, .76), v3(.78, .93, 1.06), v3(.32, .298, .245), .9),   /* 太陽在水上的反光（第三組是山谷裡的晨光：太陽在正前方，反光本來就很大片，所以淡很多，偏冷的白） */
  uClear: { value: .72 }                        /* 水多混：越大越快看不到底 */
};
const WATER = /* glsl */`
uniform vec3 uDeep, uShoal, uFoamC, uSunC; uniform float uClear, uEstuary;
/* 反光的比例：c＝法線和視線的夾角（cos），v＝粗糙度。有浪的海面，貼著看也不會變成整片鏡子 */
float waterF(float c, float v){ float s=sqrt(v); return .02+.98*pow(1.-clamp(c,0.,1.),5.*exp(-2.69*s))/(1.+22.7*s*v); }
/* 水面照到的天空：V＝從水面指向鏡頭，N＝法線。越粗糙，照到的天空越高、越藍 */
vec3 waterSky(vec3 V, vec3 N, float v){ vec3 r=reflect(-V,N); r.y=sqrt(r.y*r.y+.0009)+sqrt(v)*.55; r=normalize(r); float y=r.y, s=max(dot(r,uSunDir),0.); vec3 c=mix(uSkyLow,uSkyMid,1.-exp(-y*7.)); c=mix(c,uSkyUp,1.-exp(-y*1.9)); float g=uDay<1.?sunGlow(length(r-uSunDir)):0.; if(uDay>0.) g=mix(g,exp(-y*5.)*pow(s,4.)*.55,uDay); c=mix(c,uGlow,g); return c*c; }
/* 太陽的碎光：越粗糙越寬、越淡 */
vec3 waterGlint(vec3 V, vec3 N, float v){ vec3 h=normalize(V+uSunDir); float c=max(dot(N,h),.01), t=(1.-c*c)/(c*c), a=v*mix(1.75,2.,uEstuary)+.0006; float d=exp(-t/a)/(3.1416*a*c*c*c*c), f=.02+.98*pow(1.-max(dot(h,V),0.),5.); return uSunC*uSun*min(d*f*.25/max(V.y,.08),3.); }
/* 水裡面透出來的顏色：depth＝水深，lit 0–1＝有沒有曬到太陽，up＝浪尖（薄的地方亮一點） */
vec3 waterBody(float depth, float lit, float up){ vec3 k=exp(-max(depth,0.)*uClear*vec3(2.6,1.15,1.)); return (mix(uDeep,uShoal,k)+uShoal*up*.10)*(.62*uAmb+.38*lit*uSun); }
/* 線性光 → 最後的顏色，順便加遠處的空氣 */
vec3 waterOut(vec3 lin, vec3 P){ return airOn(sqrt(max(lin,0.)),P); }`;
const riverWater = seaPalette(WU, {
  uDeep: both(new THREE.Vector3(.009, .056, .083), new THREE.Vector3(.007, .044, .084)),    /* 深水 */
  uShoal: both(new THREE.Vector3(.051,.251,.228), new THREE.Vector3(.033,.194,.220)),   /* 淺水：亮一點的藍，只帶一點青 */
});
export { WU, WATER, riverWater };
