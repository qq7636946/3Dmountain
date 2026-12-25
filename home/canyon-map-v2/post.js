/* 四條河流向外海：最後一道（移軸模糊、水滴、速度的拖影、色調、暗角）2026-12-25 */
import * as THREE from "three";
import { fullscreen } from "./land.js";
/* ---------- 後製：四周模糊、色調 ---------- */
const D0 = `precision highp float; in vec2 v; out vec4 C; uniform sampler2D s; uniform vec2 px; vec4 g(vec2 o){ vec4 c=texture(s,v+o*px); c=vec4(clamp(c.rgb,0.,40.),1./clamp(c.a,.3,600.)); return c.r+c.g+c.b+c.a>=0.?c:vec4(0.); } void main(){ vec4 c=(g(vec2(-.5,-.5))+g(vec2(.5,-.5))+g(vec2(-.5,.5))+g(vec2(.5,.5)))*.16; c+=(g(vec2(-1.5,-.5))+g(vec2(1.5,.5))+g(vec2(-.5,1.5))+g(vec2(.5,-1.5)))*.09; C=c; }`; /* 第一次縮小：把距離換成 1/距離，近的東西才不會被天空平均掉 */
const DOWN = `precision highp float; in vec2 v; out vec4 C; uniform sampler2D s; uniform vec2 px; vec4 g(vec2 o){ vec4 c=texture(s,v+o*px); c=vec4(clamp(c.rgb,0.,40.),clamp(c.a,0.,600.)); return c.r+c.g+c.b+c.a>=0.?c:vec4(0.); } void main(){ vec4 c=g(vec2(0))*.125; c+=(g(vec2(-1,-1))+g(vec2(1,-1))+g(vec2(-1,1))+g(vec2(1,1)))*.125; c+=(g(vec2(-2,0))+g(vec2(2,0))+g(vec2(0,-2))+g(vec2(0,2)))*.0625; c+=(g(vec2(-2,-2))+g(vec2(2,-2))+g(vec2(-2,2))+g(vec2(2,2)))*.03125; C=c; }`;
const SOFT = `precision highp float; in vec2 v; out vec4 C; uniform sampler2D s; uniform vec2 px; void main(){ vec4 c=texture(s,v)*.2; vec2 a=px*1.35; c+=(texture(s,v+vec2(a.x,0.))+texture(s,v-vec2(a.x,0.))+texture(s,v+vec2(0.,a.y))+texture(s,v-vec2(0.,a.y)))*.12; a*=1.55; vec2 b=a*.7071; c+=(texture(s,v+b)+texture(s,v-b)+texture(s,v+vec2(b.x,-b.y))+texture(s,v+vec2(-b.x,b.y)))*.08; C=c; }`;

/* 一顆真的透鏡：視線折進水滴、穿過去、再折出來，看到哪裡就去這一格的畫面裡拿（所以山和天空在裡面是倒的）。
   全部在世界方向上算，球心相對於鏡頭；拿的是縮小過的畫面，水滴再小、裡面也不會一閃一閃。只在它自己那一小圈裡才跑。 */
const DROP = /* glsl */`
uniform vec4 uDp,uDb,uPj; uniform vec3 uDs,uSunD,uSunC,uSkU,uSkL; uniform vec2 uDa; uniform mat3 uVR;
vec3 around(vec3 w){ vec3 up=mix(uSkL,uSkU,1.-exp(-max(w.y,0.)*3.)), wat=uSkU*vec3(.055,.080,.105), wall=uSkU*vec3(.13,.13,.125); return mix(mix(wat,wall,smoothstep(-.30,-.02,w.y)),up,smoothstep(.10,.46,w.y)); }
vec3 seen(vec3 p,vec3 d){ vec3 q=(p+d*uDa.y)*uVR; if(q.z>-.05) return around(d); vec2 u=vec2(q.x/uPj.x,q.y/uPj.y)/-q.z; u=(u-uPj.zw)*.5+.5; vec2 o=max(vec2(0.),max(-u,u-1.)); vec2 c=clamp(u,vec2(.004),vec2(.996)); vec3 s=texture(s3,c).rgb*.55+texture(s2,c).rgb*.45; return mix(s,around(d),smoothstep(0.,.16,max(o.x,o.y))); }
/* 一種波長：進去、出來；出不來的那一圈（全反射）就是邊緣那條細細的暗帶 */
vec3 cross_(vec3 p1,vec3 n,vec3 e,float ior,out float way){ vec3 d1=refract(e,n,1./ior), dd=d1/uDs; float l=length(dd); dd/=l; float t=max(-2.*dot(p1,dd),0.); vec3 p2=p1+dd*t, m=normalize(p2/uDs), d2=refract(d1,-m,ior); way=t*.5; vec3 w=uDp.xyz+p2*uDs*uDp.w; return dot(d2,d2)<1e-6?around(reflect(d1,-m))*.34:seen(w,d2); }
vec3 drop(vec3 c,float far){
  vec3 e=normalize(uVR*vec3((v*2.-1.+uPj.zw)*uPj.xy,-1.)), sc=uDs*uDp.w, o=-uDp.xyz/sc, d=e/sc; float dl=length(d); d/=dl; float b=dot(o,d), m2=max(dot(o,o)-b*b,0.), m=sqrt(m2);
  float a=clamp((1.-m)*uDb.w+.5,0.,1.)*uDa.x; if(a<=0.) return c; float h=sqrt(max(1.-m2,0.)); vec3 p=normalize(o+d*(-b-h)); float t=(-b-h)/dl; a*=smoothstep(-.05,.04,far-t); if(a<=0.) return c;
  vec3 n=normalize(p/uDs); float nv=clamp(-dot(e,n),0.,1.), F=.02+.98*pow(1.-nv,5.), ds=.009*(.35+1.65*(1.-nv)), k0,k1,k2;
  vec3 x=vec3(cross_(p,n,e,1.333-ds,k0).r,cross_(p,n,e,1.333,k1).g,cross_(p,n,e,1.333+ds,k2).b); x*=pow(vec3(.90,.965,1.),vec3(k1))*1.10*(1.-.46*exp(-pow((nv-.29)/.13,2.)));
  vec3 r=reflect(e,n), env=around(r); vec2 ru=clamp(v+(r*uVR).xy*.07,.004,.996); env=mix(env,texture(s2,ru).rgb*1.15,.40);
  float su=max(dot(r,uSunD),0.), tp=max(r.y,0.); vec3 col=mix(x,env,F)+uSkL*pow(1.-nv,6.)*.42+uSunC*(pow(su,220.)*2.2+pow(su,36.)*.10)+uSkL*pow(tp,240.)*1.5;
  return mix(c,col,a); }`;

const FINAL = `precision highp float; in vec2 v; out vec4 C; uniform sampler2D s0,s1,s2,s3,h0; uniform vec2 p1,p2,p3,uRes; uniform vec4 uRush; uniform float uTilt,uFocus,uBand,uExp,uVig,uBlue,uWarm,uT,uCrisp;
vec3 four(sampler2D s,vec2 p){ vec2 o=p*.5; return (texture(s,v+o).rgb+texture(s,v-o).rgb+texture(s,v+vec2(o.x,-o.y)).rgb+texture(s,v+vec2(-o.x,o.y)).rgb)*.25; }
float coc(float a){ float f=1./uFocus; float z=abs(a-f)*uFocus; vec2 q=(v-vec2(.5,.52)); float e=smoothstep(.30,.86,length(q*vec2(1.12,1.0))); return clamp((smoothstep(uBand,uBand+.75,z)+e*.62)*uTilt,0.,1.); }
vec3 tone(vec3 x){ x*=uExp; return clamp((x*(2.43*x+.03))/(x*(2.32*x+.62)+.14),0.,1.); }
${DROP}
void main(){ vec4 a=texture(s0,v); /* 近處的模糊要往外暈開，邊緣才不會留一條硬線 */ float i0=1./max(a.a,.4), i1=texture(s1,v).a, i2=max(texture(s2,v).a,texture(s3,v).a), near=max(i1,i2), iz=near>1.6/uFocus?max(i0,near):mix(i0,i1,.5), k=coc(iz)*3.; vec3 c=a.rgb; c=c.r+c.g+c.b>=0.?min(c,vec3(60.)):vec3(0.);
  /* 對到焦的地方把細節收緊一點；不超過旁邊四點的最亮最暗，所以不會有白邊 */
  if(uCrisp>0.&&k<1.){ vec2 q=1./uRes; vec3 a1=texture(s0,v+vec2(q.x,0.)).rgb, a2=texture(s0,v-vec2(q.x,0.)).rgb, a3=texture(s0,v+vec2(0.,q.y)).rgb, a4=texture(s0,v-vec2(0.,q.y)).rgb, lo=min(c,min(min(a1,a2),min(a3,a4))), hi=max(c,max(max(a1,a2),max(a3,a4))); if(hi.r+hi.g+hi.b<60.&&lo.r+lo.g+lo.b>=0.){ vec3 m=(a1+a2+a3+a4)*.25; float y=dot(c,vec3(.3,.59,.11)), z=dot(m,vec3(.3,.59,.11)), w=uCrisp*(1.-.35*min(uTilt,1.))*(1.-k)*(1.-smoothstep(.0,.9,dot(hi-lo,vec3(.33))/max(y,.02)*.45)); c=clamp(c*max(1.+(y-z)/max(y,.004)*w,.4),lo*.94,hi*1.06); } }
  if(k>.02){ vec3 b1=four(s1,p1); c=mix(c,b1,min(1.,k)); if(k>1.){ c=mix(c,four(s2,p2),min(1.,k-1.)); if(k>2.) c=mix(c,four(s3,p3),k-2.); } }
  /* 貼著河面飛快的時候：近的東西往外拖成線，遠的和中間不動。拖多長＝走多快 ÷ 多近，和真的相機一樣 */
  if(uRush.z>0.){ vec2 q=v-uRush.xy, w=q*vec2(uRes.x/uRes.y,1.), y=(v-vec2(.5,.20))*vec2(2.3,4.6); float l=min(uRush.z*mix(i1,i2,.5),uRush.w)*smoothstep(.12,.62,length(w))*(1.-.62*exp(-dot(y,y))), n=length(q*l*uRes); if(n>.7){ float m=clamp(ceil(n/3.4),2.,16.); vec2 g=q*l/m; vec3 b=c; for(float i=1.;i<17.;i++){ if(i>m) break; b+=min(i*2.>m+2.?texture(s1,v-g*i).rgb:texture(h0,v-g*i).rgb,vec3(6.)); } c=mix(c,b/(m+1.),min(1.,(n-.7)*.5)); } }
  c+=max(four(s3,p3)-.92,0.)*.10; /* 只有很亮的地方有一點暈 */
  if(uDa.x>0.){ vec2 q=(v-uDb.xy)*vec2(uRes.x/uRes.y,1.); if(dot(q,q)<uDb.z*uDb.z) c=drop(c,a.a); }
  float r=length((v-.5)*vec2(1.05,.98)); c*=1.-uVig*smoothstep(.34,.92,r); c=tone(c); float l=dot(c,vec3(.3,.59,.11));
  c=mix(c,c*vec3(.93,.99,1.07)+vec3(0.,.004,.012)*(1.-l),uBlue); c=mix(c,c*vec3(1.05,1.0,.90),uWarm*.5*l); c=pow(c,vec3(1./2.2)); float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5; C=vec4(c+n/255.,1.); }`;

export function createPost(renderer, samples) {
  const o = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }, main = new THREE.WebGLRenderTarget(4, 4, { ...o, depthBuffer: true, samples }), L = [0, 1, 2].map(() => [new THREE.WebGLRenderTarget(4, 4, o), new THREE.WebGLRenderTarget(4, 4, o)]);
  const px = () => ({ value: new THREE.Vector2 }), v3 = (...a) => ({ value: new THREE.Vector3(...a) }), v4 = (...a) => ({ value: new THREE.Vector4(...a) }), first = fullscreen(D0, { s: { value: null }, px: px() }), down = fullscreen(DOWN, { s: { value: null }, px: px() }), soft = fullscreen(SOFT, { s: { value: null }, px: px() });
  const fin = fullscreen(FINAL, { s0: { value: main.texture }, s1: { value: L[0][1].texture }, s2: { value: L[1][1].texture }, s3: { value: L[2][1].texture }, h0: { value: L[0][0].texture }, p1: px(), p2: px(), p3: px(), uRes: px(), uTilt: { value: 1 }, uFocus: { value: 40 }, uBand: { value: .2 }, uExp: { value: 1 }, uVig: { value: .5 }, uBlue: { value: .4 }, uWarm: { value: .4 }, uT: { value: 0 }, uCrisp: { value: 0 },
    /* 拖影：消失點 x y、強度、上限 */ uRush: v4(.5, .42, 0, .055),
    /* 水滴：球心（相對鏡頭）＋半徑、畫面上的圓（中心、半徑、半徑幾個點）、投影、三個方向的胖瘦、[顯現, 看多遠]、鏡頭方向、天光 */
    uDp: v4(0, 0, -10, .4), uDb: v4(), uPj: v4(1, 1, 0, 0), uDs: v3(1, 1, 1), uDa: px(), uVR: { value: new THREE.Matrix3() }, uSunD: v3(0, .4, -1), uSunC: { value: new THREE.Color(1, 1, 1) }, uSkU: { value: new THREE.Color(.3, .4, .5) }, uSkL: { value: new THREE.Color(.6, .7, .75) } });
  const flat = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }); let fw = 4, fh = 4;
  const c = new THREE.Vector3(), up = new THREE.Vector3();
  return { main, fin, flat, size(w, h) { main.setSize(w, h); fw = w; fh = h; L.forEach((l, i) => l.forEach(t => t.setSize(Math.max(1, w >> i + 1), Math.max(1, h >> i + 1)))); ["p1", "p2", "p3"].forEach((k, i) => fin.u[k].value.set(1 / L[i][0].width, 1 / L[i][0].height)); fin.u.uRes.value.set(w, h); },
    /* 速度的拖影：k 0–1（0＝完全不跑），x y 是往哪裡去（畫面上 0–1） */
    rush(k = 0, x = .5, y = .42) { fin.u.uRush.value.set(x, y, k > .004 ? k * .27 : 0, .055); },
    /* 放一顆水滴：at 世界座標、r 半徑、s 三個方向的胖瘦、a 顯現 0–1（0＝完全不跑） */
    drop(cam, at, r, s, a, far = 26) { const u = fin.u; if (!(a > .002)) { u.uDa.value.x = 0; return false; } c.copy(at).applyMatrix4(cam.matrixWorldInverse); const z = -c.z, e = cam.projectionMatrix.elements; if (z < r * 1.5) { u.uDa.value.x = 0; return false; } const R = r * Math.max(s.x, s.y, s.z), nx = e[0] * c.x / z - e[8], ny = e[5] * c.y / z - e[9], ph = R / Math.sqrt(Math.max(1e-4, z * z - R * R)) * e[5] * .5;
      u.uDp.value.set(at.x - cam.position.x, at.y - cam.position.y, at.z - cam.position.z, r); u.uDs.value.copy(s); u.uDb.value.set(nx * .5 + .5, ny * .5 + .5, ph * 1.12 + 3 / fh, Math.max(2, ph * fh)); u.uPj.value.set(1 / e[0], 1 / e[5], e[8], e[9]); u.uDa.value.set(a, far); u.uVR.value.setFromMatrix4(cam.matrixWorld); return Math.abs(nx) < 1.2 && Math.abs(ny) < 1.2; },
    draw(scene, cam, film) { /* film：破水時畫面最後那一層薄薄的水 */ renderer.setRenderTarget(main); renderer.render(scene, cam); let src = main; for (const [a, b] of L) { const q = src === main ? first : down; q.u.s.value = src.texture; q.u.px.value.set(1 / src.width, 1 / src.height); q.draw(renderer, a); soft.u.s.value = a.texture; soft.u.px.value.set(1 / a.width, 1 / a.height); soft.draw(renderer, b); src = b; } if (film) { if (flat.width !== fw || flat.height !== fh) flat.setSize(fw, fh); fin.draw(renderer, flat); film.u.s.value = flat.texture; film.draw(renderer, null); } else fin.draw(renderer, null); } };
}
