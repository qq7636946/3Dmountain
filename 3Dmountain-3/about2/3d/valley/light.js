/* 全站同一個光：太陽、天空、空氣。所有畫面都從這裡拿，顏色才會一致（2026-12-26）
   貼圖和畫面存的都是「最後看到的顏色」（sRGB），不再做色調處理。需要混光的地方先平方、算完再開根號。 */
import * as THREE from "three";
const v3 = (r, g, b) => new THREE.Vector3(r, g, b), hex = h => v3((h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255);
/* 色調：0＝原本亮一點、暖一點的樣子，1＝index-v3 那種冷灰藍。網址加 ?tone=0–1 可以直接比，面板（按 P）上是「色調」。
   天空和水的顏色各存兩組，照這個數字混（只在改數字的時候算一次）；岩石、草、海鷗在 toneOn 裡換。
   第三組（dawn）是山谷裡的晨光：太陽在正前方，天空由深藍到淺灰藍，遠的崖壁化進淡藍的空氣。sunAt() 每一格照走到哪裡把兩邊混好，著色器不用多算 */
const duo = [], asked = parseFloat(new URLSearchParams(location.search).get("tone")); let tone = asked >= 0 && asked <= 1 ? asked : .6, day = 1;
const blend = ([v, a, b, c, dip]) => { v.lerpVectors(a, b, tone); if (c && day < 1) { v.lerp(c, 1 - day); if (dip) v.multiplyScalar(1 - dip * 4 * day * (1 - day)); } };
export const both = (a, b, dawn = null, dip = 0) => { const u = { value: a.clone().lerp(b, tone), dawn }; duo.push([u.value, a, b, dawn, dip]); return u; };   /* dip：太陽換邊走到一半時先收掉幾成（水上的碎光才不會滑過整片海） */
const turn = (d, dawn) => { const u = { value: d.clone(), day: d, dawn }; duo.push([u.value, d, d, dawn]); return u; }, v4 = (x, y, z, w) => new THREE.Vector4(x, y, z, w);
/* 兩個太陽（bake/data/sun.json 也是這兩個方向）：DAY 從左前方來、離地 31 度；DAWN 在山谷正前方、離地 24 度。SUN 是現在的那一個，只改裡面的數字，拿著它的人都會跟著變 */
export const DAY = v3(-0.6755, 0.5150, -0.5277).normalize(), DAWN = v3(0.4289, 0.4067, -0.8066).normalize(), SUN = DAY.clone();
const Q0 = (k, d) => { const v = parseFloat(new URLSearchParams(location.search).get(k)); return v >= 0 ? Math.min(v, .6) : d; };
export const U = {
  uTone: { get value() { return tone; }, set value(t) { tone = t; duo.forEach(blend); } },
  uT: { value: new THREE.Vector4(.8, .85, .6, .7) },
  uTall: { value: Q0("wall", .4) },   /* 山谷兩邊的山往上拉多少：0＝烘焙時的高度，.4＝和 index-v3 差不多高。只拉山谷那一段，水邊和四條河那邊不動（網址 ?wall=0–.6、面板「山谷高度」） */
  uTime: { value: 0 }, uCam: { value: v3(0, 0, 0) }, uSunDir: { value: SUN },
  uDay: { value: 1 },      /* 0 山谷的晨光 → 1 白天 */
  uSun: { value: 1.06 },   /* 陽光多強：只乘在曬到太陽的地方 */
  uAmb: { value: 1.25 },   /* 陰影裡多亮 */
  uBlue: { value: 0 },     /* 往品牌藍偏多少 0–1 */
  uAir: { value: .35 },    /* 遠處的藍色空氣多濃 0–1 */
  uShade: { value: .35 },  /* 飄過地面的雲影多明顯 0–1 */
  uSkyUp: both(hex(0x5c8ab3), hex(0x4a74a3), hex(0x1b4f85)), uSkyMid: both(hex(0x99bad4), hex(0x92b4d1), hex(0xe5f2fb)), uSkyLow: both(hex(0xbccfdc), hex(0xa0bad1), hex(0xc2d3e3)), uGlow: both(hex(0xf0e2cc), hex(0xe2eaf0), hex(0xf6f9fb)), uHaze: both(hex(0x9db7cb), hex(0x7c9bb7), hex(0x98b3cd)),   /* 晨光的天空是照 index-v3 的畫面量出來再配的，和它差 5/255 */
  uHalo: turn(v4(0, 7.06, .0125, .0185), v4(.92, 7.06, .0125, .0185)),    /* 太陽的光暈：多亮、散多快（每弧度，7 大約是 8 度減到三分之一）；太陽全白的半徑、邊緣化開到哪裡（弧度，直徑約 1.8 度） */
  uFog: turn(v4(28, .0064, .85, .35), v4(9, .0500, .85, .62)),            /* 遠處空氣：從多遠開始、多濃、最多幾成、朝太陽那邊多亮 */
  uVeil: { value: 0 },                                                    /* 逆光時光暈漫到岩壁、草、水面上多少：sunAt() 照太陽有沒有被山擋住來給 */
  uLit: turn(v4(1, 1, 0, 0), v4(1.25, .80, 0, 0))                         /* 陸地：陽光、陰影各再乘多少 */
};
/* 走到 p 的時候是哪一個太陽：山谷裡晨光，p .41–.50 爬升時慢慢轉成白天，自由探索一律白天。snap＝馬上到位（換站、第一格）；不然最快一秒轉完，從空中飛回山谷時天色才不會跳 */
export const GLARE = { value: .16 };   /* 光暈漫出來最多幾成 */
const SEEN = "ffffffffffffffffffffffffffffeb6200000000000000000000005cfffffffffffffffffffffffffffffffffffffffffffffffffffffeccdeffffffffffffffffffffffffffffecdefffffffffffffffffffffffffffffffffffff";   /* 走到哪裡時太陽露出多少（p 0–.46，0 全擋住 – f 全看到）：bake/life/sun_seen.py 算的，地形換了要重跑 */
const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, AZ = v => Math.atan2(v.x, -v.z), EL = v => Math.asin(v.y), only = new URLSearchParams(location.search).get("sun"), seen = p => { const x = Math.min(1, Math.max(0, p / .46)) * (SEEN.length - 1), i = x | 0, a = parseInt(SEEN[i], 16), b = parseInt(SEEN[i + 1] ?? SEEN[i], 16); return (a + (b - a) * (x - i)) / 15; }; let was = -1;
/* 橫著拿的手機標題在畫面最上面：晨光低 7.5 度，太陽和光暈才不會躲在字後面 */
export const lowSun = on => { const e = (on ? 16.5 : 24) * Math.PI / 180, a = Math.atan2(.4289, .8066); DAWN.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); was = -1; };
export function sunAt(p, explore = false, dt = 1, snap = true) {
  const to = only === "day" || explore ? 1 : only === "dawn" ? 0 : smooth(.41, .50, p); day = snap ? to : day + Math.min(dt * 1.1, Math.max(-dt * 1.1, to - day)); U.uVeil.value = GLARE.value * seen(p) * (1 - day); if (day === was) return day; was = day;
  const a = AZ(DAWN) + (AZ(DAY) - AZ(DAWN)) * day, e = EL(DAWN) + (EL(DAY) - EL(DAWN)) * day; if (day === 1) SUN.copy(DAY); else if (day === 0) SUN.copy(DAWN); else SUN.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); U.uDay.value = day; duo.forEach(blend); return day;
}
/* 色調越偏 index-v3（uTone 越大）：sunK 讓岩石上的陽光變柔、ambK 讓陰影亮一點；toneOn(顏色) 把岩石收成冷灰藍、黃草轉綠。陸地在 airOn 之前用；植物用 toneBy(顏色,0.)；海鷗維持白色。
   uT＝岩石陽光減多少、岩石亮度、明暗拉開、陰影加亮。skyAt(方向)：那個方向的天空顏色（含太陽和光暈）。sunGlow(離太陽幾弧度)：光暈多濃 0–1，水面倒影也用。airOn(顏色, 位置)：加上遠處的空氣。都用最後看到的顏色
   airMix(位置)：同一件事拆成「顏色×a＋rgb」，網格夠細的東西（陸地、河）在頂點算好、每個畫素只剩一次乘加 */
/* 往上拉：越高的地方拉越多，貼近水面的幾乎不動；z 38–60、x 0–26 之間慢慢收掉。陸地和草用同一條，草才會站在地上。tallAt 是同一條的 JS 版 */
/* 山道的出口(2026-12-29 客戶:「山道直接跟 about.html 一樣到外海去了,不用再留山谷」):兩邊的岸往下收進水裡,後面的陸地都不畫,外海從 z 這裡開始。
   外海的水是同一片(sea.js),整片搬過來接在出口;away = 鏡頭走過這裡以後,山、草、河、倒影都在背後,整個不算;shift = 出口的座標 → 原本外海的座標 */
/* sink:高的崖壁比岸邊早收(看起來是一個岬角,不是切開的一片);最後那一段把水上單獨剩下的一塊石頭壓下去 */
export const CAPE = { away: 77, open: 52, gone: 61.5, shift: [10, 0, -110.5], sink: "(70.*(1.-smoothstep(63.,70.,q.z-4.*smoothstep(1.6,4.6,q.y)+1.1*sin(q.x*.52+.6)+.6*sin(q.x*1.37+1.)))+.5*(1.-smoothstep(.9,1.5,length(q.xz-vec2(-30.2,70.75)))))" };
export const TALL = /* glsl */`uniform float uTall; float tall(vec3 q){ float y=max(q.y,0.); return q.y+uTall*y*y/(y+2.)*smoothstep(38.,60.,q.z)*(1.-smoothstep(0.,26.,q.x))-CAPE(q); }`.replace("CAPE(q)", CAPE.sink);
export const tallAt = (x, y, z) => y + U.uTall.value * y * y / (y + 2) * smooth(38, 60, z) * (1 - smooth(0, 26, x));
export const LIGHT = /* glsl */`
uniform float uTime, uSun, uAmb, uBlue, uAir, uShade, uTone, uDay, uVeil; uniform vec4 uT, uHalo, uFog, uLit; uniform vec3 uCam, uSunDir, uSkyUp, uSkyMid, uSkyLow, uGlow, uHaze;
float rockOf(vec3 c){ return 1.-smoothstep(-.02,.07,c.g-max(c.r,c.b)); }
float sunK(float rk){ return uSun*uLit.x*(1.-uT.x*uTone*(.45+.55*rk)); }
float ambK(){ return uAmb*uLit.y*(1.+uT.w*uTone); }
vec3 toneBy(vec3 c, float rk){ float w=max(c.r-c.b,0.), hot=rk*smoothstep(.62,.95,c.r/(c.b+.001)); c+=uTone*w*vec3(-.30,-.04,.16)*(1.-rk); c=mix(c,dot(c,vec3(.3,.59,.11))*mix(vec3(.84,1.09,.86),vec3(.84,1.03,1.20),rk),mix(.45,.85,rk)*uTone); c*=1.-uTone*(1.-mix(.74,uT.y*(1.-.26*hot),rk)); return mix(c,c*c*(3.-2.*c),uT.z*uTone); }
vec3 toneOn(vec3 c){ return toneBy(c,rockOf(c)); }
float sunGlow(float a){ return uHalo.x*exp(-a*uHalo.y); }
vec3 skyAt(vec3 d){ float y=max(d.y,0.); vec3 c=mix(uSkyLow,uSkyMid,1.-exp(-y*7.)); c=mix(c,uSkyUp,1.-exp(-y*1.9));
  if(uDay>0.){ float s=max(dot(d,uSunDir),0.); c=mix(c,uGlow,exp(-y*5.)*pow(s,4.)*.55*uDay); c+=uGlow*(pow(s,60.)*.10+pow(s,900.)*.35)*uDay; }
  if(uDay<1.){ float a=length(d-uSunDir); c=mix(c,uGlow,sunGlow(a)); c=mix(c,vec3(.96,.978,.99),smoothstep(uHalo.w,uHalo.z,a)*(1.-uDay)); } return c; }
vec4 airMix(vec3 P){ vec3 v=P-uCam; float d=length(v), a=(1.-exp(-max(d-uFog.x,0.)*uFog.y*uAir))*uFog.z, s=max(dot(v/d,uSunDir),0.), s3=s*s*s, s6=s3*s3, g=s6*s6*s3*uVeil; return vec4(mix(uHaze,uGlow,s3*uFog.w)*(a*(1.-g))+uGlow*g,(1.-a)*(1.-g)); }
vec3 airOn(vec3 col, vec3 P){ vec4 m=airMix(P); return col*m.a+m.rgb; }`;
