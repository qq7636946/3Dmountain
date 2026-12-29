/* 四條河的水滴（2026-12-28 晚）。
   節奏（2026-12-29 重排，跟著一鏡到底的路線）：四滴從四個河口直直浮起，在海灣上排成一道弧，由左到右就是第一到第四項
   → 鏡頭往右繞，弧跟著轉遠近，每一滴在畫面上幾乎不移動，不再自己左右甩 → 輪到的那一滴放大變亮，和下面那排名稱同步
   → 弧慢慢收攏，合成一大滴，浮出 Finnovation 字標 → 落回海裡。
   位置全部由捲動決定，停手就停；只有反光慢慢流。四滴裡面不放東西，就是純粹的水。 */
import * as THREE from "three";
import { createTank } from "./drops-wave.js";
import { U, LIGHT } from "../index-v4/core/light.js";
import { createWord, SHEET } from "./drops-word.js?v=pure-1228b";
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, soft = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * t * (t * (t * 6 - 15) + 10); };
/* 一條不停的曲線：經過每個點的位置和快慢都照表，中間平滑接起來 */
const glide = (K, x) => { let i = 0; while (i < K.length - 2 && x > K[i + 1][0]) i++; const [x0, y0, m0] = K[i], [x1, y1, m1] = K[i + 1], h = x1 - x0, t = (x - x0) / h; if (t < 0) return y0 + m0 * (x - x0); if (t > 1) return y1 + m1 * (x - x1); const s = t * t, c = s * t; return (2 * c - 3 * s + 1) * y0 + (c - 2 * s + t) * h * m0 + (3 * s - 2 * c) * y1 + (c - s) * h * m1; };

export const LOOK = {
  small: .0341,     /* 四河的基準半徑，用於軌跡、觸控範圍與合體尺寸 */
  beadScale: .80,   /* 四顆分開的水滴縮小兩成，最後一顆維持原尺寸 */
  big: .072,   /* 合成後的大水滴：正圓的半徑（跟原本橢圓一樣大） */
  wide: .172, slim: .36, tall: .36,   /* 弧的一半寬：橫的畫面取寬的幾成、直的取幾成、高最多幾成 */
  arc: .384, deep: .72, gather: .10,   /* 每一滴隔幾度（弧度）、前後遠近差多少、繞過去的時候慢慢收攏幾成 */
  front: 1.56,      /* 輪到的那一滴有多大（基準的幾倍） */
  high: 3.0,        /* 離水面幾個半徑 */
  near: 1.62, mirror: .76, ring2: .65
};
export const TIME = {
  rise: [.474, .526], step: .011, drift: [.50, .615], hold: [[.526, .610], [.506, .606]],   /* hold：從河口上方停進弧裡（橫的畫面、直的畫面） */
  item: [.632, .091],   /* 第一項在哪裡、每一項隔多遠：輪流的速度從頭到尾一樣，不停也不衝 */
  turn: [[.560, -.200, 0], [.632, -.140, 1.6], [.722, .060, 2.7], [.814, .320, 3.0], [.905, .590, 2.9], [.990, .830, 2.7]],   /* 弧轉到幾度（弧度）、那一刻轉多快：跟鏡頭繞海灣的角度差不多 */
  close: [.885, .986], join: [.986, 1.018], ink: [1.000, 1.032], sink: [1.046, 1.100]
};
/* 每一條河：在河口的哪裡冒出來、順著水流出去一點點（x, z），和各自飄多高 */
const PATH = [[[-35.8, -51.5], [-38.6, -55], [-41, -58]], [[-8.2, -42.5], [-8, -47], [-7.8, -52]], [[15.2, -42.5], [14, -47], [12.8, -52]], [[39.6, -50], [33.4, -54], [29, -57.5]]], HIGH = [13.5, 15.0, 15.0, 13.5];
/* 環景三站：[位置, 往哪看] */
const STAND = [[[-5, 13, -36], .32], [[-26, 8, -76], -.98], [[20, 8, -64], -2.45]];

export const GLASS = /* glsl */`
uniform sampler2D env; uniform vec4 uSA, uSB; uniform vec3 uLay; uniform vec2 uAz; uniform vec3 uGlint;
/* 環景：上排三格，左右、上下都把解析度集中在前方和地平線 */
vec3 lay(vec3 d, float i, float az, float b){ d=normalize(d); float x=(atan(d.x,-d.z)-az)*.31830989; x-=2.*floor(x*.5+.5); float y=-asin(clamp(d.y,-1.,1.))*.63661977; vec2 u=vec2(x*(1.9-.9*abs(x)),y*(1.7-.7*abs(y)))*.5+.5; u.y=clamp(u.y,.012,.988); return textureLod(env,vec2((346.*i+5.+u.x*336.)/1040.,(4.+168.*u.y)/176.),max(0.,b-.608)).rgb; }
// 限制環景的視差。遠處的水珠仍能折射出倒轉的海平線，近岸保留實際位移。
vec3 around(vec3 C,vec3 d,float b){
  vec3 disp=C-mix(uSA.xyz,uSB.xyz,uLay.x);
  vec3 p=d+disp*inversesqrt(1764.+7.84*dot(disp,disp));
  vec3 m;
  if(uLay.x>.999)m=lay(p,uSB.w,uAz.y,b);
  else {
    m=lay(p,uSA.w,uAz.x,b);
    if(uLay.x>.001)m=mix(m,lay(p,uSB.w,uAz.y,b),uLay.x);
  }
  return m*m;
}
// 透射與反射分開計算，沿視線厚度吸收紅光；同一個光源照亮四滴與合體的曲面。
vec3 water(vec3 C,vec3 e,vec3 x,vec3 y,vec3 t,vec2 q1,float s,float px){
  float nv=sqrt(max(.00001,1.-s*s)),sr=s*.7502,cr=sqrt(1.-sr*sr);
  float S=s*cr-nv*sr,K=nv*cr+s*sr;
  vec2 q=q1*s;
  vec3 d=e*(2.*K*K-1.)-t*(2.*S*K);
  d+=uLay.y*(x*(.065*q.y+.043*q.x)+y*(.051-.113*q.x*q.x))*nv;
  float b=clamp(log2(137.*(1./nv-.75/cr)/max(px,2.)),0.,3.4);
  vec3 c=around(C,d,b);
  float l=dot(c,vec3(.30,.59,.11));
  c=mix(c,l*vec3(.79,1.05,1.14),.25)*(vec3(1.)-vec3(.245,.063,.007)*cr);
  vec3 n=t*s-e*nv, r=e+2.*nv*n;
  float g=1.-nv, g2=g*g, F=.0204+.9796*g2*g2*g;
  float band=(nv-.277)*8.6;
  c*=(1.-.56*exp(-band*band))*(1.-F);
  // 上半球映天空，背光一側映深水，交界跟著相機俯仰移動。
  float sky=smoothstep(-.046,.108,r.y);
  vec3 reflected=mix(vec3(.042,.112,.192),mix(uSkyLow,uSkyUp,.65*max(r.y,0.)),sky);
  c+=reflected*F+.075*uSkyMid*sky;
  float h=clamp(dot(r,uSunDir),0.,1.);
  c+=uGlint*(2.45*pow(h,716.)+.088*pow(h,72.));
  vec2 up=normalize(vec2(.74*dot(uSunDir,x)-.21+uLay.y,1.));
  float k=dot(q1,up), peak=smoothstep(.55,1.,k);
  float w=(s-.823+.053*q.x)*27.;
  vec2 fleck=q-.686*up-vec2(up.y,-up.x)*.117;
  float spot=1./(1.+dot(fleck,fleck)*762.);
  c+=uSkyLow*(peak*peak*exp(-w*w)*1.04+.09*peak)+vec3(1.,.99,.95)*spot*spot*1.78;
  float focus=s-.878+.052*q.x;
  float caustic=(1.-smoothstep(.006,.073,abs(focus)))*smoothstep(.12,.985,-k);
  c+=vec3(.27,.708,.99)*((.56-.24*q.x)*caustic+.25*F);
  c+=uSkyLow*(.21+.33*peak)*smoothstep(.951,.995,s);
  return c;
}
`;
export const HEAD = /* glsl */`precision highp float; precision highp int; uniform mat4 viewMatrix; ${LIGHT}`;
/* ---------- 分開的四滴（和最後那一大滴）：和畫面平行的圓片，每一點算出圓球 ---------- */
const VS = /* glsl */`precision highp float; in vec3 position; in float aI; uniform mat4 viewMatrix, projectionMatrix; uniform vec4 uD[4], uS[4]; out vec2 q; flat out int vI;
void main(){ vI=int(aI+.5); vec4 D=uD[vI], S=uS[vI]; q=position.xy*(1.+2./max(S.z,2.)); vec2 k=q*S.xy; vec3 X=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), Y=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); gl_Position=S.w<.004?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(D.xyz+(X*k.x+Y*k.y)*D.w,1.); }`;
/* 大水滴裡面：中間是深一點的水，字標隔著水折射出來；越靠邊越彎，邊緣帶真實水透鏡色散 */
const INSIDE = /* glsl */`
uniform sampler2D uWord; uniform float uFit; float fine;   /* fine：這一點該讀多細的一層 */
vec4 pick(vec2 p){ if(max(abs(p.x),abs(p.y))>=.985)return vec4(0.); return textureLod(uWord,p*.5+.5,fine); }
vec3 lens(vec3 c,vec2 p,float r,float show){
  vec4 m=pick(p); float dark=pick(p+vec2(-.036,.051)).a;
  c*=1.-.42*dark*show;                                    /* 字的影子落在水裡 */
  float disp=.0115*r*r*smoothstep(.26,.92,r);
  if(disp>.0006 && abs(p.y)<.985){
    vec4 mr=pick(p*(1.-disp)), mb=pick(p*(1.+disp));
    float lr=mr.r/max(mr.a,.001), lg=m.g/max(m.a,.001), lb=mb.b/max(mb.a,.001);
    return vec3(mix(c.r,lr*lr,mr.a*show),mix(c.g,lg*lg,m.a*show),mix(c.b,lb*lb,mb.a*show));
  }
  vec3 g=m.rgb/max(m.a,.001); return mix(c,g*g,m.a*show);
}
vec3 well(vec3 c,vec2 q,float r,float show){               /* 深水 */
  float core=1.-smoothstep(.22,.97,r);
  return mix(c,c*.22+mix(vec3(.002,.022,.058),vec3(.016,.090,.165),.5+.5*q.y),core*show*.95);
}
vec3 mark(vec3 c,vec2 q,float r,float show){
  c=well(c,q,r,show); vec2 p=q*(.90+.14*r*r)/.86; p.y*=uFit;
  return lens(c,p,r,show);
}`;
const FS = RIPPLE => /* glsl */`${HEAD} ${GLASS} ${INSIDE} ${RIPPLE}
in vec2 q; flat in int vI; out vec4 o;
uniform vec4 uD[4], uS[4], uIc[4];
uniform float uAll, uSway;
void main(){
  vec4 D=uD[vI], S=uS[vI], T=uIc[vI];
  float s=length(q), a=clamp((1.-s)/max(fwidth(s),.0001)+.5,0.,1.);
  fine=clamp(log2(max(length(dFdx(q)),.0001)*${(SHEET.w / 2 / .86).toFixed(1)})-.62,0.,4.);
  if(a<=0.) discard;
  s=min(s,.9995);
  vec3 e=normalize(D.xyz-uCam),Y=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
  vec3 x=normalize(cross(e,Y)), y=cross(x,e);
  vec2 q1=q/max(s,.001);
  vec3 t=x*q1.x+y*q1.y;
  float nv=sqrt(1.-s*s);
  /* 水面的張力：形狀被帶著走的時候，裡面的折射也跟著擺一下 */
  float bent=clamp(s*(1.+uSway*(q1.x*q1.x-q1.y*q1.y)*nv),0.,.9995);
  vec3 c=water(D.xyz,e,x,y,t,q1,bent,S.z);
  if(uAll>.5&&T.x>.001){ vec3 bare=c; c=mark(c,q,s,T.x);
    c=mix(c,max(c,bare),smoothstep(.55,.95,s)*T.x);          /* 水面在字的前面：上緣的窗光再疊一次，字才像在水裡 */
    c+=uSkyLow*(.10*T.x)*smoothstep(.15,.95,q.y)*(1.-smoothstep(.60,.92,s)); }
  else {
    /* 輪到正前方或滑鼠指向的那顆純水滴：下緣焦散月牙與水邊天光微微甦醒，與下方四站同步呼應 */
    float focusLit=(1.-uAll)*T.y;
    c+=vec3(.085,.255,.39)*focusLit*smoothstep(.46,.95,s)*smoothstep(.26,-.95,q1.y)+uSkyLow*(.105*focusLit)*smoothstep(.935,.996,s);
  }
  c=mix(c,uSkyLow*.72,T.w*.64);                              /* 遠的那一滴淡一點 */
  if(D.y<D.w*1.35){                                          /* 碰到水面：水線跟著海面真的高低走，水貼著球爬高一點 */
    vec3 X=D.xyz+D.w*(x*q.x*S.x+y*q.y*S.y-e*nv); vec2 g=X.xz/D.w; float H=.020*(sin(dot(g,vec2(2.7,1.6))+uTime*1.9)+sin(dot(g,vec2(-1.7,3.4))-uTime*1.3));
    if(uAll>.5)H+=ripple(length(X.xz-uRip.xy)*uRip.z).y*uRip.w;
    float h=X.y/D.w-H, w=fwidth(h)*.75+.004, up=smoothstep(-w,w,h), dp=max(-h,0.);
    c=mix(c,vec3(.022,.080,.150)+c*.62,uAll*(1.-smoothstep(-.6,1.15,D.y/D.w))*.55);          /* 越往下，裡面越像海水 */
    float gone=uAll*(1.-smoothstep(-.96,-.35,D.y/D.w)); c=mix(c,min(c,vec3(.050,.135,.215)+.35*c*c),gone); a*=1.-.55*gone*(1.-smoothstep(-.95,-.55,D.y/D.w));          /* 快沉沒時不留一塊亮白 */
    float lip=1.-smoothstep(0.,.17,h); vec3 N2=normalize(x*q.x+y*q.y-e*nv); float sun=.55+.45*dot(normalize(N2.xz+1e-4),normalize(uSunDir.xz));
    c=mix(c,mix(vec3(.030,.110,.180),uSkyLow*uSkyLow*.95,smoothstep(.015,.10,h)*sun),lip*lip*.80);   /* 水面彎上來的那一小圈：下緣暗、上緣接住天光 */
    c=mix(c,c*vec3(.45,.75,.92)+vec3(.004,.030,.050),1.-up); a*=mix(exp(-dp*6.5)*.38,1.,up);
  }
  a*=S.w; o=vec4(sqrt(max(c,0.))*a,a);
}`;
/* 小水珠：照重力飛，順著速度拉長；用時間走，不會停在半空中 */
const BEADS = 14;
const VB = /* glsl */`precision highp float; in vec3 position; in float aI; uniform mat4 viewMatrix, projectionMatrix; uniform vec4 uP[${BEADS}], uV[${BEADS}]; out vec2 q; out float vA;
void main(){ int i=int(aI+.5); vec4 D=uP[i], M=uV[i]; vA=M.w; q=position.xy*1.25; vec3 X=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), Y=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
  vec2 m=vec2(dot(X,M.xyz),dot(Y,M.xyz)); float l=length(m), k=1.+min(l*.20,.9); vec2 n=l>.01?m/l:vec2(0.,1.), g=n*(q.y*k)+vec2(n.y,-n.x)*(q.x/sqrt(k)); gl_Position=vA<.01?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(D.xyz+(X*g.x+Y*g.y)*D.w,1.); }`;
const FB = /* glsl */`${HEAD}
in vec2 q; in float vA; out vec4 o;
void main(){ float s=length(q), a=clamp((1.-s)/max(fwidth(s),.0001)+.5,0.,1.)*vA; if(a<=0.)discard;
  vec3 c=mix(vec3(.05,.17,.27),uSkyLow*uSkyLow*.80,smoothstep(-.8,1.,q.y)); vec2 g=q-vec2(-.25,.38); c+=vec3(.60,.66,.70)*exp(-dot(g,g)*11.); o=vec4(sqrt(c)*a,a)*.86; }`;
/* 四滴合流。正交於鏡頭的平面上求前表面。 */
const VG = /* glsl */`precision highp float; in vec3 position; uniform mat4 viewMatrix, projectionMatrix; uniform vec4 uC, uQ; uniform vec2 uX; out vec2 q;
void main(){ q=position.xy*uQ.x; vec3 X=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), Y=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); gl_Position=projectionMatrix*viewMatrix*vec4(uC.xyz+(X*q.x*uX.x+Y*q.y*uX.y)*uC.w,1.); }`;
const FG = /* glsl */`${HEAD} ${GLASS} ${INSIDE}
in vec2 q; out vec4 o;
uniform vec4 uC,uQ,uB[4]; uniform vec2 uX;
/* 四個球心共面。可直接解 smooth union 的前表面 z² 與梯度，
   不逐步追蹤光線。權重使用最大項作基準，避免小尺寸時浮點溢出。 */
void main(){
  vec4 dx=q.x-vec4(uB[0].x,uB[1].x,uB[2].x,uB[3].x);
  vec4 dy=q.y-vec4(uB[0].y,uB[1].y,uB[2].y,uB[3].y);
  vec4 h=vec4(uB[0].w*uB[0].w)-dx*dx-dy*dy;
  float peak=max(max(h.x,h.y),max(h.z,h.w));
  vec4 w=exp2((h-peak)*(1.44269504/uQ.y));
  float sum=dot(w,vec4(1.));
  float z2=peak+uQ.y*log(sum);
  float a=clamp(.5+z2/max(fwidth(z2),.00001),0.,1.);
  if(a<=0.)discard;
  vec3 N=normalize(vec3(dot(w,dx)/sum,dot(w,dy)/sum,sqrt(max(.0001,z2))));
  vec3 e=normalize(uC.xyz-uCam), Y=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
  vec3 x=normalize(cross(e,Y)), y=cross(x,e);
  float s=min(length(N.xy),.9995);
  vec2 q1=N.xy/max(s,.001);
  vec3 c=water(uC.xyz,e,x,y,x*q1.x+y*q1.y,q1,s,uQ.w);
  fine=clamp(log2(max(length(dFdx(q)),.0001)*${(SHEET.w / 2 / .86).toFixed(1)}*uLay.z)-.62,0.,4.); vec2 qq=q*uLay.z; float r=length(qq);
  if(uQ.z>.001)c=mark(c,qq,r,uQ.z);
  o=vec4(sqrt(max(c,0.))*a,a);
}`;
/* 四滴從河面浮起時的水波（河面自己的網格不讀海的水波，所以在這裡畫）。 */
const VW = /* glsl */`precision highp float;
in vec3 position; in float aI;
uniform mat4 viewMatrix,projectionMatrix; uniform vec4 uD[4],uW[4]; uniform vec3 uCam;
out vec3 vW; flat out int vI;
void main(){
  vI=int(aI+.5); vec4 D=uD[vI], W=uW[vI];
  vec2 toEye=uCam.xz-D.xz; float dist=max(.001,length(toEye));
  vec2 v=toEye/dist, r=vec2(-v.y,v.x);
  float k=D.w, top=max(0.,D.y+k), ring=W.z>.004?W.x*1.18:0.;
  float span=dist*top/(top+max(.01,uCam.y))+k*1.18;
  float side=max(k*1.38,ring), back=max(D.y>k ? .22*k : k*1.16,ring);
  vec2 p=D.xz+r*position.x*side+v*(position.y>0.?max(span,ring):-back);
  vW=vec3(p.x,.07,p.y);
  gl_Position=W.z<.004?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(vW,1.);
}`;
const FW = /* glsl */`${HEAD}
in vec3 vW; flat in int vI; out vec4 o;
uniform vec4 uD[4],uW[4];
void main(){
  vec4 D=uD[vI], W=uW[vI]; vec2 p=vW.xz-D.xz, v=normalize(uCam.xz-D.xz); float d=length(p); vec2 n=p/max(d,.001);
  d+=.10*sin(p.x*2.3+uTime*.9)+.08*sin(p.y*3.1-uTime*1.2);
  float w=max(W.x*.105,.13), x=(W.x-d)/w, env=smoothstep(-1.,.5,x)*exp(-max(x,0.)*.36), t=cos(x*2.3)*env*(.30+.70*dot(n,v)), b=max(t,0.)*W.z, k=max(-t,0.)*W.z;
  vec3 C=vec3(.50,.74,.86)*b*.60; float A=clamp(b*.55+k*.42,0.,.8);
  o=vec4(C,A);
}`;

export async function createDrops(ctx) {
  const { renderer, camera: cam } = ctx, L = { ...LOOK }, T = { ...TIME }, here = new URL("./", import.meta.url), take = async (n, f) => { const t = await new THREE.TextureLoader().loadAsync(new URL(n, here).href); t.colorSpace = THREE.NoColorSpace; t.flipY = false; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; f(t); await ctx.feed?.(t); return t; };
  const env = await take("drops-sky.webp", t => { t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; });
  const v4 = (n = 4) => Array.from({ length: n }, () => new THREE.Vector4()), D = v4(), Sh = v4(), Ti = v4(), Wa = v4(), B = v4(), Pt = v4(BEADS), Pv = v4(BEADS);
  const rip = ctx.ripple.uniforms, tank = createTank(rip), u = { ...U, ...rip, env: { value: env }, uSA: { value: new THREE.Vector4() }, uSB: { value: new THREE.Vector4() }, uAz: { value: new THREE.Vector2() }, uLay: { value: new THREE.Vector3(0, .02, 1.12) }, uGlint: { value: new THREE.Vector3(1, .95, .86) }, uD: { value: D }, uS: { value: Sh }, uIc: { value: Ti }, uW: { value: Wa }, uAll: { value: 0 }, uSway: { value: 0 }, uWord: { value: null }, uFit: { value: SHEET.w / SHEET.h } };
  const gu = { ...u, uB: { value: B }, uC: { value: new THREE.Vector4() }, uQ: { value: new THREE.Vector4(3, .2, .02, 50) }, uX: { value: new THREE.Vector2(1, 1) }, uLay: { value: new THREE.Vector3(0, .02, 1.12) } };
  const word = createWord(renderer, { GLASS, HEAD, uniforms: u }); u.uWord.value = gu.uWord.value = word.texture;
  const quad = n => { const p = [], a = [], x = []; for (let i = 0; i < n; i++) { for (const [X, Y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { p.push(X, Y, 0); a.push(i); } x.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("aI", new THREE.Float32BufferAttribute(a, 1)); g.setIndex(x); return g; };
  const base = { glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
  const four = quad(4), one = quad(1), ten = quad(BEADS), mesh = (g, vertexShader, fragmentShader, uniforms, order) => { const m = new THREE.Mesh(g, new THREE.RawShaderMaterial({ ...base, vertexShader, fragmentShader, uniforms })); m.frustumCulled = false; m.renderOrder = order; return m; };
  const wet = mesh(four, VW, FW, u, 7), balls = mesh(four, VS, FS(ctx.ripple.GLSL), u, 8), blob = mesh(one, VG, FG, gu, 8), beads = mesh(ten, VB, FB, { ...U, uP: { value: Pt }, uV: { value: Pv } }, 8), object = new THREE.Group(); object.name = "drops"; object.add(wet, beads, balls, blob); object.visible = false;
  /* ---------- 位置 ---------- */
  const curve = PATH.map(P => new THREE.CatmullRomCurve3(P.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, "centripetal")), v = new THREE.Vector3(), w = new THREE.Vector3(), fwd = new THREE.Vector3(), O = Array.from({ length: 4 }, () => ({ x: 0, y: 0, r: 0, c: 0, X: 0, Y: 0, hitY: 0, px: 0, z: 0, hover: 0, was: 1, hit: false })); let W = innerWidth, H = innerHeight, foc = 900;
  const see = (P, R, o) => { v.copy(P).applyMatrix4(cam.matrixWorldInverse); const z = -v.z; v.applyMatrix4(cam.projectionMatrix); o.x = (v.x * .5 + .5) * W; o.y = (.5 - v.y * .5) * H; o.r = R * foc / z; o.c = P.y / R; return o; };   /* 場景 → 畫面：位置、半徑（點），離水面幾個半徑 */
  const put = (x, y, r, c, out) => { v.set(x / W * 2 - 1, 1 - y / H * 2, .5).unproject(cam).sub(cam.position).normalize(); const k = v.dot(fwd), d = cam.position.y / Math.max(.03, -v.y + r * c * k / foc), R = r * d * k / foc; w.copy(cam.position).addScaledVector(v, d); return out.set(w.x, w.y, w.z, R); };   /* 畫面 → 場景：剛好離水面 c 個半徑 */
  const still = ctx.app.still || matchMedia("(prefers-reduced-motion: reduce)").matches;
  const S = { a: 0, points: O, hover: -1 };
  const order = [0, 1, 2, 3], arcX = [0, 0, 0, 0], arcZ = [0, 0, 0, 0];
  const feel = { a: 0, va: 0, j: 0, jv: 0, first: true };   /* 手感：滾動帶出來的一點點拉長和回彈，停手一秒內歸零 */
  S.tank = tank; S.rip = rip;
  const api = { object, S, look: L, time: T, D, u, gu, word, update };
  ctx.app.riverDrops = S;
  /* ---------- 小水珠 ---------- */
  const drip = Array.from({ length: BEADS }, () => ({ t: 9, life: 0, x: 0, y: 0, z: 0, u: 0, v: 0, w: 0, r: 0, R: 1 })), GRAVITY = 8.5; let nextDrip = 0, seed = 1;
  const any = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; };
  const throwDrip = (x, y, z, u1, v1, w1, r, R, wait = 0) => { const o = drip[nextDrip++ % BEADS]; Object.assign(o, { t: -wait, life: 1.6, x, y, z, u: u1, v: v1, w: w1, r, R }); };
  function fly(dt) { let n = 0; for (let i = 0; i < BEADS; i++) { const o = drip[i]; Pv[i].w = 0; if (o.t > o.life) continue; o.t += dt; if (o.t < 0) { n++; continue; } o.v -= GRAVITY * o.R * dt; o.x += o.u * dt; o.y += o.v * dt; o.z += o.w * dt; if (o.y < -o.r) { o.t = 9; continue; } n++; Pt[i].set(o.x, o.y, o.z, o.r); Pv[i].set(o.u / o.R, o.v / o.R, o.w / o.R, ss(0, .06, o.t)); } beads.visible = n > 0; return n; }
  /* ---------- 球和海面 ---------- */
  const lock = { on: false, x: 0, z: 0, r: 0 }, off = { x: 0, z: 0, r: 0 }, body = { c: 9, V: 0, fresh: true, p: 0 };
  const under = c => { const d = clamp(1 - c, 0, 2); return d * d * (3 - d) / 4; };   /* 球泡在水裡幾成 */
  /* c：球心離水面幾個半徑。排開多少水就推多少波；快速碰到水才有水花 */
  function touch(P, c, dt) {
    const R = P.w, V = under(c), jump = body.fresh || Math.abs(c - body.c) > 1.4, speed = jump ? 0 : (body.c - c) / dt, r = Math.sqrt(Math.max(0, 1 - c * c));
    if (!jump) {
      const dV = V - body.V; if (Math.abs(dV) > 1e-5) tank.push(dV, r);
      if (!still && body.c > .52 && c <= .52 && speed > 1.3) { const n = Math.min(7, 2 + speed * 1.3 | 0), k = Math.min(1.2, speed / 3.6); for (let i = 0; i < n; i++) { const th = (i + any() * .85) / n * Math.PI * 2, out = .55 + any() * .75, up = 1.1 + any() * 1.3; throwDrip(P.x + Math.cos(th) * R * 1.02, R * .03, P.z + Math.sin(th) * R * 1.02, Math.cos(th) * R * out * k, R * up * k, Math.sin(th) * R * out * k, R * (.018 + any() ** 2 * .034), R, any() * .07); } }
      if (!still && body.c > -.98 && c <= -.98 && speed > .8) for (let i = 0; i < 2; i++) throwDrip(P.x, R * .10, P.z, (any() - .5) * R * .35, R * (2.5 + i * .7), (any() - .5) * R * .35, R * (.060 - i * .022), R, .24 + i * .03);
      if (!still && body.c < 1.02 && c >= 1.02 && speed < -.5) for (let i = 0; i < 4; i++) throwDrip(P.x + (any() - .5) * R * .5, R * (.10 + any() * .06), P.z + (any() - .5) * R * .5, 0, -R * .2, 0, R * (.024 + any() * .022), R, i * .07 + any() * .05);
    }
    body.c = c; body.V = V; body.fresh = false;
    rip.uRip.value.set(P.x, P.z, 1 / R, 1); rip.uTouch.value.set(r, .115 * ss(0, .45, r), .17, 0);
  }
  function calmDown(dt) { tank.step(dt); if (!tank.alive && rip.uTouch.value.y < .001) rip.uRip.value.w = 0; }
  function update(f) {
    const p = f.q;
    const dt = Math.min(.05, f.dt || .016), place_ = f.stage !== "under" && f.stage !== "earth" && !f.explore, on = place_ && p > T.rise[0] && p < T.sink[1];
    rip.uOrbs.value = on ? 1 : 0; rip.uOrbA.value.fill(0);
    if (!on) {
      S.a = 0; feel.first = true; balls.visible = blob.visible = wet.visible = false; rip.uTouch.value.y = 0; body.fresh = true;
      if (!place_ || p < 1 || p > 1.4) { if (tank.alive) tank.reset(); rip.uRip.value.w = 0; lock.on = false; off.x = off.z = off.r = 0; for (const o of drip) o.t = 9; object.visible = false; return; }
      calmDown(dt); object.visible = fly(dt) > 0; return;                /* 球不見了，波還在走 */
    }
    object.visible = wet.visible = true;
    W = f.w; H = f.h; const clock = still ? 0 : f.time;
    cam.getWorldDirection(fwd); foc = cam.projectionMatrix.elements[5] * H * .5;
    word.eye.setFromMatrix4(cam.matrixWorld);
    /* 海平線在畫面的哪裡：環平行海面，前後的高低和大小都照真的透視 */
    w.set(fwd.x, 0, fwd.z).normalize().multiplyScalar(1e4).add(cam.position); w.y = cam.position.y; w.project(cam); const sky = (.5 - w.y * .5) * H;
    const guide = clamp(Math.min(H * L.small, W * .0649), Math.min(22, W * .066), 43), r0 = guide * L.beadScale, r1 = Math.max(guide * 1.9, Math.min(84, H * L.big));
    const [holdA, holdB] = T.hold[W < H ? 1 : 0], hold = soft(holdA, holdB, p), close = ss(T.close[0], T.close[1], p), join = ss(T.join[0], T.join[1], p), single = p >= T.join[1], gluing = p >= T.join[0] && !single, sink = clamp((p - T.sink[0]) / (T.sink[1] - T.sink[0]));
    /* 輪到第幾滴：等速，經過每一項都不停下來 */
    const a = (p - T.item[0]) / T.item[1];
    if (feel.first) { feel.a = a; feel.first = false; feel.j = feel.jv = feel.va = 0; }
    const va = clamp((a - feel.a) / dt, -6, 6); feel.a = a; feel.va += (va - feel.va) * Math.min(1, dt * 12);
    if (still) feel.j = 0; else { const want = clamp(feel.va * .014, -.032, .032); feel.jv += ((want - feel.j) * 210 - feel.jv * 9) * dt; feel.j += feel.jv * dt; if (Math.abs(feel.j) + Math.abs(feel.jv) < 2e-4) feel.j = feel.jv = 0; }
    const sway = feel.j;
    const shimmer = still ? 0 : .138 * Math.sin(clock * .83) + .046 * Math.sin(clock * 1.77); u.uLay.value.y = gu.uLay.value.y = shimmer;
    /* 相鄰環景只在轉向時交疊 */
    const scene = p < .76 ? ss(.53, .72, p) : 1 + ss(.80, .985, p), station = Math.min(1, scene | 0), A = STAND[station], Z = STAND[station + 1];
    u.uSA.value.set(A[0][0], A[0][1], A[0][2], station); u.uSB.value.set(Z[0][0], Z[0][1], Z[0][2], station + 1); u.uAz.value.set(A[1], Z[1]); u.uLay.value.x = gu.uLay.value.x = scene - station;
    const day = U.uDay.value; u.uGlint.value.set(mix(.95, 1, day), mix(.985, .95, day), mix(1.02, .86, day));
    balls.material.depthTest = !(hold >= 1 && close < 1);   /* 排成弧的時候永遠在最前面，後面的山不會切到水滴 */ four.setDrawRange(0, single ? 6 : 24); balls.visible = !gluing; blob.visible = gluing; u.uAll.value = single ? 1 : 0; u.uSway.value = sway; S.a = p < T.close[1] ? ss(.511, .542, p) : 0; const orb = (i, P, a) => { rip.uOrb.value[i].copy(P); rip.uOrbA.value[i] = a; };
    const side = Math.min(W * mix(L.slim, L.wide, clamp((W / H - .6) / .8)), H * L.tall, W * .5 - guide * 1.7 - (W > 760 && H > 480 ? 150 : 8)), cx = W * .5, mid = Math.max(H * (W > H ? .392 : .405), sky + guide * 3.6), cy1 = H * .5;
    const ink = ss(T.ink[0], T.ink[1], p) * (1 - ss(.10, .62, sink));
    const yaw = (still ? 0 : .10 * Math.sin(clock * .5)) + (1 - ink) * -.35;
    if (single) {
      /* 合體後收緊、回彈一次就停；落水前先微微提起，再加速沉下去 */
      const t = clamp((p - T.join[1]) / (T.sink[0] - T.join[1])), bounce = .050 * Math.sin(t * Math.PI * 2.5) * (1 - t) ** 2, P = put(cx, cy1, r1, 1.36, D[0]), fall = sink * sink * (1.7 - .7 * sink), lift = .10 * Math.sin(Math.PI * clamp(sink / .30)) * (1 - sink);
      /* 開始往下，就固定在海上的同一點（鏡頭繼續走）；往回捲、離開水面之後，再慢慢回到畫面中央 */
      if (p >= T.sink[0]) { if (!lock.on) { lock.on = true; lock.x = P.x + off.x; lock.z = P.z + off.z; lock.r = P.w + off.r; } off.x = lock.x - P.x; off.z = lock.z - P.z; off.r = lock.r - P.w; } else { lock.on = false; const k = Math.exp(-dt * 5); off.x *= k; off.z *= k; off.r *= k; }
      P.x += off.x; P.z += off.z; P.w += off.r; const R = P.w, c = mix(1.36 + lift, -1.22, fall); P.y = R * c;
      const sx = 1 + bounce * .45, sy = sx;   /* 永遠是正圓：回彈只有大小，不壓扁 */
      Sh[0].set(sx, sy, r1, 1); u.uSway.value = bounce * .8; Ti[0].set(1 - ss(.22, .62, sink), 1, 0, 0);
      touch(P, c, dt); calmDown(dt); fly(dt); orb(0, P, 1 - ss(.4, 1, -c)); Wa[0].set(0, 0, 0, 0);
      for (let i = 1; i < 4; i++) { Sh[i].w = 0; Wa[i].set(0, 0, 0, 0); }
      word.draw({ yaw, ink }); return;
    }
    /* 弧（平放在海灣上）：轉到幾度、每一滴離鏡頭多遠。左右只算一半的遠近，兩端再往中間拉一點，整組一直在正中央 */
    const turn = glide(T.turn, Math.max(p, T.turn[0][0])), size = side / .56 * (1 - L.gather * ss(.60, .93, p)); let mx = 0, mz = 0;
    for (let i = 0; i < 4; i++) { const th = (i - 1.5) * L.arc - turn; arcX[i] = Math.sin(th); arcZ[i] = Math.cos(th); mx += arcX[i] / 4; mz += arcZ[i] / 4; }
    for (let i = 0; i < 4; i++) { arcZ[i] -= mz; arcX[i] = (arcX[i] - mx) * (1 + (1 / (1 - L.deep * arcZ[i]) - 1) * .5); }   /* 左右一半照透視、一半固定在名稱上方 */
    const even = (arcX[0] + arcX[3]) * .3;
    const heat = i => (1 - ss(.18, .82, Math.abs(i - clamp(a, 0, 3)))) * hold * (1 - ss(.905, .965, p));
    const place = (i, o) => { const k = 1 / (1 - L.deep * arcZ[i]); o.z = arcZ[i]; o.rx = cx + mix(arcX[i] - even, (i - 1.5) * .36, .5) * size; o.ry = sky + (mid - sky) * k; o.rr = guide * mix(k, L.front, heat(i)); return o; };
    /* 收攏以後圍成一圈，正對鏡頭：上、左、下、右，跟弧上的前後左右順序一樣，所以不會交叉；慢慢轉，越靠近轉得越快一點 */
    const swirl = clamp((p - T.close[0]) / (T.join[1] - T.close[0])), phi = i => (i - 2) * Math.PI / 2 + .30 - .9 * swirl * swirl;
    body.fresh = true; rip.uTouch.value.y = 0; calmDown(dt);
    if (gluing) {
      /* 四滴共面，解同一個連續的水面；一邊轉一邊併進來 */
      const k = mix(.18, .74, ss(0, .67, join)), scale = r1 / r0, target = mix(1, scale, ss(.12, .92, join)), r = Math.sqrt(target * target - k * Math.LN2 * 2 * ss(.16, .88, join)), sep = L.near * (1 - join), height = mix(2.6, 1.36, join), C = put(cx, cy1, r0 * target, height, gu.uC.value); C.w /= target;
      gu.uX.value.set(1, 1);
      gu.uQ.value.set(sep + Math.sqrt(r * r + k * 1.387) + 2 / r0, k, ink > 0 ? ss(.55, .98, join) : 0, r0 * target); gu.uLay.value.z = 1 / target;
      const blend = ss(.18, .77, join);
      for (let i = 0; i < 4; i++) {
        const th = phi(i), dx = Math.sin(th) * sep, dy = -Math.cos(th) * sep; B[i].set(dx, dy, 0, r);
        const keep = i ? 1 - blend : 1, x = i ? dx : dx * (1 - blend), y = i ? dy : dy * (1 - blend), radius = i ? r : mix(r, target, blend); put(cx + r0 * x, cy1 - r0 * y, r0 * radius, (height * target + y) / radius, D[i]); Wa[i].set(0, 0, 0, 0); orb(i, D[i], keep);
      }
      word.draw({ yaw, ink }); return;
    }
    for (let i = 0; i < 4; i++) {
      const o = O[i], at = T.rise[0] + i * T.step, rise = clamp((p - at) / (T.rise[1] - T.rise[0])), up = ss(0, 1, rise); o.hover += ((S.hover === i ? 1 : 0) - o.hover) * Math.min(1, dt * 13); place(i, o);
      const lit = Math.max(heat(i), o.hover * .8, close), show = ss(.34, .84, rise); o.up = up; o.rise = rise; o.lit = lit; o.show = show;
      let X = o.rx, Y = o.ry, rr = o.rr * (1 + .07 * o.hover), c = L.high;
      if (hold < 1) {   /* 從自己的河口直直浮起，再停進弧裡（弧的位置就在河口上方，幾乎不用橫移） */
        curve[i].getPoint(ss(T.drift[0], T.drift[1], p), w); const R = 2.156 * mix(.30, 1, ss(.05, .95, rise)); w.y = mix(-R * 1.05, HIGH[i], up * (.65 + .35 * up)); see(w, R, o);
        X = mix(o.x, X, hold); Y = mix(o.y, Y, hold); rr = mix(mix(o.r, guide * .92, ss(.13, .95, rise)), rr, hold); c = mix(o.c * o.r / rr, c, hold);
      }
      if (close > 0) { const e = close, th = phi(i), ring = L.near * r0; X = mix(X, cx + Math.sin(th) * ring, e); Y = mix(Y, cy1 + Math.cos(th) * ring, e); rr = mix(rr, guide, e); c = mix(c, 2.6 - Math.cos(th) * L.near, ss(0, .55, close)); }
      o.X = X; o.Y = o.hitY = Y; o.hitRadius = rr; o.px = rr * L.beadScale; o.c2 = c / mix(L.beadScale, 1, close); o.hit = show > .5 && p < T.close[0] + .02;
    }
    order.sort((m, n) => O[m].px - O[n].px);
    for (let j = 0; j < 4; j++) {   /* 遠的先畫 */
      const i = order[j], o = O[i], P = put(o.X, o.Y, o.px, o.c2, D[j]), contact = Math.sin(Math.PI * ss(.19, .75, o.rise)), sx = 1 - .116 * contact + sway * hold;
      Sh[j].set(sx, 1 / sx, o.px, ss(.10, .60, o.rise)); Ti[j].set(o.show, o.lit, i, .36 * clamp(-o.z) * hold * (1 - close));
      Wa[j].set(1.96 * L.beadScale * mix(.65, 2.8, o.up), o.rise, L.ring2 * ss(0, .26, o.rise) * (1 - ss(.40, 1, o.rise)), 0); orb(j, P, ss(.34, .95, o.rise));
      if (!still && o.was < .40 && o.rise >= .40 && o.rise < .95) {
        // 小水花沿原本的水面基準落下，縮放球體不延長飛行時間。
        const baseR = P.w / L.beadScale;
        for (let m = 0; m < 3; m++) throwDrip(P.x + (any() - .5) * P.w * .5, P.y - baseR * .86, P.z + (any() - .5) * P.w * .5, 0, 0, 0, P.w * (.035 + any() * .035), baseR, m * .08);
      }
      o.was = o.rise;
    }
    fly(dt);
  }
  api.ready = (async () => { await renderer.compileAsync?.(object, cam, ctx.scene); await renderer.compileAsync?.(word.scene, word.cam); word.draw({ yaw: 0, ink: 1 }); })().catch(() => {});
  api.dispose = () => { env.dispose(); four.dispose(); one.dispose(); ten.dispose(); word.dispose(); for (const m of [wet, balls, blob, beads]) m.material.dispose(); };
  return api;
}
