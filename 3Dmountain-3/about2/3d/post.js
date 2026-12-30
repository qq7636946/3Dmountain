/* 對焦、暗角、字後面的影子（2026-12-29，about2 用）
   山谷先畫在一張多重取樣的小本子上，連遠近一起留著；這裡照遠近決定哪裡清楚、哪裡化開，最後一道才上螢幕。
   停在一站的時候焦點在水滴上，遠山退到焦外；失焦用光圈的圓盤去化，水面的碎光會變成一顆一顆柔柔的光斑。
   不需要化開的地方原樣輸出，和首頁山道一點不差。 */
import * as THREE from "three";
import { fullscreen, LIGHTS } from "./gpu.js";

/* 這一點有多遠（沿著視線，單位同場景）：陸地看深度；水不寫深度，照水面算；天空當作無限遠 */
export const AWAY = /* glsl */`uniform highp sampler2D dT; uniform vec4 uPr; uniform vec2 uNF; uniform vec4 uUp;
float away(vec2 p,float z){ vec3 r=vec3((p*2.-1.+uPr.zw)*uPr.xy,-1.); float l=length(r), d=uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x)), y=dot(uUp.xyz,r); return (y<-.0004?min(d,uUp.w/-y):d)*l; }`;

const HEAD = `precision highp float; precision highp sampler2D; in vec2 v; out vec4 C;`;
/* 模糊的半徑（畫布的點）：照真的鏡頭，看「1/距離」和焦點差多少。焦點上是 0，往後慢慢增加、到天邊就停；往前越近越大。
   uLens=焦點多遠、天邊的倍數、前景的倍數、最大 */
const COC = `uniform vec4 uLens; float coc(float a){ float z=a*uLens.x-1., q=abs(z); return min((z>0.?uLens.z:uLens.y)*q*q/(q+.35),uLens.w); }`;
/* 第一次縮小：換成光的強度，透明度那一格放 1/距離（四點裡最近的那一個：邊緣算前面的，前面的顏色才不會漏到後面） */
const HALF = `${HEAD} uniform sampler2D s; uniform vec2 px; ${LIGHTS} ${AWAY}
vec3 g(vec2 o){ return E(textureLod(s,v+o*px,0.).rgb); }
void main(){ vec3 c=(g(vec2(-.5,-.5))+g(vec2(.5,-.5))+g(vec2(-.5,.5))+g(vec2(.5,.5)))*.16+(g(vec2(-1.5,-.5))+g(vec2(1.5,.5))+g(vec2(-.5,1.5))+g(vec2(.5,-1.5)))*.09;
  ivec2 I=ivec2(gl_FragCoord.xy)*2, M=textureSize(dT,0)-1; float a=900.; for(int i=0;i<4;i++){ ivec2 q=min(I+ivec2(i&1,i>>1),M); a=min(a,away((vec2(q)+.5)/vec2(M+1),texelFetch(dT,q,0).r)); } C=vec4(c,1./max(a,.3)); }`;
/* 再縮小兩次；1/距離取附近最大的，等於把前景往外長一圈（前景的模糊要暈到外面去，先知道附近有沒有） */
const DOWN = `${HEAD} uniform sampler2D s; uniform vec2 px; float a=0.; vec3 g(vec2 o){ vec4 t=textureLod(s,v+o*px,0.); a=max(a,t.a); return t.rgb; }
void main(){ vec3 c=g(vec2(0))*.125; c+=(g(vec2(-1,-1))+g(vec2(1,-1))+g(vec2(-1,1))+g(vec2(1,1)))*.125; c+=(g(vec2(-2,0))+g(vec2(2,0))+g(vec2(0,-2))+g(vec2(0,2)))*.0625; c+=(g(vec2(-2,-2))+g(vec2(2,-2))+g(vec2(-2,2))+g(vec2(2,2)))*.03125; C=vec4(c,a); }`;

/* 光圈的圓盤：兩圈固定的點（不轉、不撒雜點，所以不閃也看不到格子；點和點之間在最後一道補滿）。
   前景、後景分開算：前景的可以暈出去蓋住後面，後景的只留在自己的地方，清楚的東西不會被旁邊弄髒。透明度=前景蓋住多少 */
const DISC = `${HEAD} uniform sampler2D s1,s2,s3; uniform vec2 p1; ${COC}
const vec3 P[18]=vec3[](vec3(0.870,0.000,0.87),vec3(0.435,0.753,0.87),vec3(-0.435,0.753,0.87),vec3(-0.870,0.000,0.87),vec3(-0.435,-0.753,0.87),vec3(0.435,-0.753,0.87),vec3(0.429,0.165,0.46),vec3(0.072,0.454,0.46),vec3(-0.357,0.289,0.46),vec3(-0.429,-0.165,0.46),vec3(-0.072,-0.454,0.46),vec3(0.357,-0.289,0.46),vec3(0.753,0.435,0.87),vec3(0.000,0.870,0.87),vec3(-0.753,0.435,0.87),vec3(-0.753,-0.435,0.87),vec3(-0.000,-0.870,0.87),vec3(0.753,-0.435,0.87));
#define TAP vec3 o=P[i]; float r=o.z*R; vec4 s=textureLod(s1,v+o.xy*R*p1,0.); float k=coc(s.a)*.5, q=s.a*f>1.?smoothstep(.65,1.4,k):0., l=1.+.35*min(dot(s.rgb,vec3(.33)),4.), e=q*smoothstep(r-.7,r+.5,k)*R*R/max(k*k,.25), h=(1.-q)*max(smoothstep(r-.45,r+.45,s.a<c0.a*.92?mix(min(k,own),k,thin):k),fore*.06)*l; A+=e; e*=l; n+=s.rgb*e; W+=e; b+=s.rgb*h; B+=h;
void main(){ vec4 c0=textureLod(s1,v,0.); float f=uLens.x, own=coc(c0.a)*.5, m=max(textureLod(s2,v,0.).a,textureLod(s3,v,0.).a), R=max(own,m*f>1.?coc(m)*.5:0.), thin=1.-smoothstep(.12,.3,own); if(max(R,uLens.y*.37)<.2){ C=vec4(c0.rgb,0.); return; } R=max(R,thin*max(1.2,.42*uLens.y)); bool calm=m*f<1.||coc(m)<1.3;      /* 附近沒有模糊的前景：清楚的地方取六點、只化開一點點的地方取十二點就夠 */
  float fore=c0.a*f>1.?smoothstep(.65,1.4,own):0., n0=fore*min(R*R/max(own*own,.25),19.), B=(1.-fore)*(1.-.97*thin)+.001, W=n0+.0001, A=n0; vec3 b=c0.rgb*B, n=c0.rgb*n0;
  for(int i=0;i<6;i++){ TAP }
  if(!calm||thin<=.5) for(int i=6;i<12;i++){ TAP }
  if(!calm||thin<=.5&&R>1.35) for(int i=12;i<18;i++){ TAP }
  A=min(A/19.,1.)*smoothstep(.2,.8,R); C=vec4(mix(b/B,n/W,A),A); }`;

const FINAL = `${HEAD} uniform sampler2D s0,s1,s2,s3,discT; uniform vec2 p1,p2,p3,uRes; uniform float uOn,uVig,uCalm; uniform vec4 uAt[2]; uniform vec2 uAtK,uAtE; uniform float uWarm;
${LIGHTS} ${AWAY} ${COC}
vec4 four(sampler2D s,vec2 p){ return (textureLod(s,v+p,0.)+textureLod(s,v-p,0.)+textureLod(s,v+vec2(p.y,-p.x)*vec2(p1.x/p1.y,p1.y/p1.x),0.)+textureLod(s,v-vec2(p.y,-p.x)*vec2(p1.x/p1.y,p1.y/p1.x),0.))*.25; }
void main(){ const vec3 Y=vec3(.3,.59,.11); ivec2 I=ivec2(gl_FragCoord.xy); vec3 c=texelFetch(s0,I,0).rgb; float k=0.; vec3 x=vec3(0.);
  /* 哪裡化開、化開多少。清楚的東西旁邊兩三點也留著原樣，邊緣才不會毛 */
  if(uOn>0.){ float f=uLens.x, i0=1./clamp(away(v,texelFetch(dT,I,0).r),.3,900.), i1=textureLod(s1,v,0.).a, R=min(coc(i0),coc(max(i0,i1))), m=textureLod(s3,v,0.).a, Q=max(R,m*f>1.?coc(m):0.)*.5; k=smoothstep(.45,1.7,R);
#ifdef BOKEH
    if(k>0.||m*f>1.){ vec2 o=p1*vec2(.92,.38)*(.42+.26*Q), z=vec2(o.y,-o.x)*vec2(p1.x/p1.y,p1.y/p1.x); vec4 d=vec4(0.); float W=0.; if(m<i0*1.04) d=four(discT,o), W=1.; else
      for(int i=0;i<4;i++){ vec2 u=v+(i<2?o:z)*(i%2==0?1.:-1.); float a=textureLod(s1,u,0.).a, w=mix(1.,.004+smoothstep(1.3,2.8,coc(a)),smoothstep(1.04,1.15,a/i0)); d+=textureLod(discT,u,0.)*w; W+=w; }      /* 前面有清楚的草葉就不取它的顏色，葉子旁邊不會有一圈光 */
      d/=W; k=max(k,min(1.,d.a*1.8)); x=d.rgb; }
#else
    float l=log2(max(Q*1.2,.5)); k=max(k,smoothstep(.6,2.,Q)); if(k>0.){ x=l<0.?four(s1,p1*.5).rgb:l<1.?mix(four(s1,p1*.5).rgb,four(s2,p2*.5).rgb,l):mix(four(s2,p2*.5).rgb,four(s3,p3*.5).rgb,min(l-1.,1.)); }
#endif
  }
#ifdef AA
  /* 手機沒有多重取樣：山崖、草的邊緣沿著邊的方向抹平一點 */
  if(k<1.){ vec2 q=1./uRes; vec3 n1=textureLod(s0,v+vec2(-q.x,q.y),0.).rgb, n2=textureLod(s0,v+q,0.).rgb, n3=textureLod(s0,v-q,0.).rgb, n4=textureLod(s0,v+vec2(q.x,-q.y),0.).rgb; vec4 L=vec4(dot(n1,Y),dot(n2,Y),dot(n3,Y),dot(n4,Y)); float m=dot(c,Y), lo=min(m,min(min(L.x,L.y),min(L.z,L.w))), hi=max(m,max(max(L.x,L.y),max(L.z,L.w)));
    if(hi-lo>max(.06,hi*.20)){ vec2 d=vec2(-((L.x+L.y)-(L.z+L.w)),(L.x+L.z)-(L.y+L.w)); d=clamp(d/(min(abs(d.x),abs(d.y))+max((L.x+L.y+L.z+L.w)*.03125,.0078)),-6.,6.)*q; vec3 A=.5*(textureLod(s0,v-d*.16667,0.).rgb+textureLod(s0,v+d*.16667,0.).rgb), B=A*.5+.25*(textureLod(s0,v-d*.5,0.).rgb+textureLod(s0,v+d*.5,0.).rgb); float b=dot(B,Y); c=b<lo||b>hi?A:B; } }
#endif
  vec3 t=c*c; if(k>0.) t=T(mix(E(c),x,k));
  /* 字後面：越亮的地方壓得越多（像攝影師加一片漸層鏡），本來就暗的山壁幾乎不動；壓暗的同時把顏色補濃一點，所以天還是藍的、草還是綠的，也看不出一塊影子 */
  { vec2 a0=(v-uAt[0].xy)*uAt[0].zw, a1=(v-uAt[1].xy)*uAt[1].zw; float d0=dot(a0,a0), d1=dot(a1,a1), w=uAtK.x/(1.+pow(d0,uAtE.x))+uAtK.y/(1.+pow(d1,uAtE.y));
    if(w>.004){ float l=dot(mix(T(textureLod(s3,v,0.).rgb),t,.4),Y); vec3 g=1./(1.+w*uCalm*min(l,.74)*mix(vec3(1.38,1.,.76),mix(vec3(1.28,1.01,.84),vec3(1.05,1.,.96),uWarm),smoothstep(.52,.84,l))); t*=g; float y=dot(t,Y); t=max(y+(t-y)*(1.4-.4*g.g),0.); } }
  c=sqrt(t)*(1.-uVig*smoothstep(.34,.94,length((v-.5)*vec2(1.05,.98)))); C=vec4(c+(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.,1.); }`;

export function createPost(renderer, tier) {
  const high = tier === "high", low = tier === "low", L = THREE.LinearFilter, V = (...a) => ({ value: new THREE["Vector" + a.length](...a) }), o = { depthBuffer: false, minFilter: L, magFilter: L, generateMipmaps: false, colorSpace: THREE.NoColorSpace };
  const main = new THREE.WebGLRenderTarget(4, 4, { ...o, depthBuffer: true, samples: high ? 4 : low ? 0 : 2 }); main.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); main.depthTexture.minFilter = main.depthTexture.magFilter = THREE.NearestFilter;
  const M = [0, 1, 2].map(() => new THREE.WebGLRenderTarget(4, 4, { ...o, type: THREE.HalfFloatType })), soft = high ? new THREE.WebGLRenderTarget(4, 4, { ...o, type: THREE.HalfFloatType }) : null, speck = new THREE.WebGLRenderTarget(2, 2, o);
  const far = { dT: { value: main.depthTexture }, uPr: V(1, 1, 0, 0), uNF: V(.1, 4000), uUp: V(0, 1, 0, 1) };
  const u = { ...far, s0: { value: main.texture }, s1: { value: M[0].texture }, s2: { value: M[1].texture }, s3: { value: M[2].texture }, discT: { value: soft?.texture || null }, p1: V(1, 1), p2: V(1, 1), p3: V(1, 1), uRes: V(1, 1), uLens: V(4, 0, 0, 9), uOn: { value: 0 }, uVig: { value: .14 }, uCalm: { value: 3 }, uAt: { value: [new THREE.Vector4(.5, .5, 1, 1), new THREE.Vector4(.5, .5, 1, 1)] }, uAtK: V(0, 0), uAtE: V(4, 4), uWarm: { value: 0 } };
  let tall = 1; const half = fullscreen(HALF, { ...far, s: u.s0, px: V(1, 1) }), d1 = fullscreen(DOWN, { s: u.s1, px: V(1, 1) }), d2 = fullscreen(DOWN, { s: u.s2, px: V(1, 1) }), disc = high ? fullscreen(DISC, u) : null, fin = fullscreen(FINAL, u, { ...(high && { BOKEH: 1 }), ...(low && { AA: 1 }) });
  function size(w, h) { main.setSize(w, h); main.depthTexture.image.width = w; main.depthTexture.image.height = h; const n = k => [Math.max(2, Math.ceil(w / (1 << k))), Math.max(2, Math.ceil(h / (1 << k)))]; M.forEach((t, i) => t.setSize(...n(i + 1))); soft?.setSize(...n(1)); u.uRes.value.set(w, h); half.u.px.value.set(1 / w, 1 / h); u.p1.value.set(1 / M[0].width, 1 / M[0].height); u.p2.value.set(1 / M[1].width, 1 / M[1].height); u.p3.value.set(1 / M[2].width, 1 / M[2].height); d1.u.px.value.copy(u.p1.value); d2.u.px.value.copy(u.p2.value); tall = h / 900; }
  /* 鏡頭：焦點在多遠(dist)、光圈開多大（open 0–1，0=全部清楚，和首頁山道一點不差）。far/near=天邊、前景的模糊（點，畫面高 900 的時候） */
  function lens(dist, open, far, near, most) { u.uLens.value.set(dist, far * open * tall, near * open * tall, most * tall); u.uOn.value = Math.max(far * .74, near * 3.7) * open * tall > .45 ? 1 : 0; }
  function draw(scene, cam) {
    const e = cam.projectionMatrix.elements, m = cam.matrixWorld.elements; u.uPr.value.set(1 / e[0], 1 / e[5], e[8], e[9]); u.uNF.value.set(cam.near, cam.far); u.uUp.value.set(m[1], m[5], m[9], Math.max(.02, m[13]));
    renderer.setRenderTarget(main); renderer.render(scene, cam); half.draw(renderer, M[0]); d1.draw(renderer, M[1]); d2.draw(renderer, M[2]);
    if (disc && u.uOn.value) disc.draw(renderer, soft);      /* 鏡頭在走的時候全部是清楚的，圓盤那一道不用做 */
    fin.draw(renderer, null);
  }
  return { u, fin, main, mips: M, passes: [half, d1, d2, disc].filter(Boolean), tiny: () => speck, size, lens, draw };
}
