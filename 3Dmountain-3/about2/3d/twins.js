/* 水滴在水裡的倒影(2026-12-29):最近的三顆各有一份簡單的替身,只畫進河面的倒影圖,主畫面看不到。
   所以倒影會跟山壁的倒影一起被河面的波拉長、切開,不用另外算。 */
import * as THREE from "three";
import { LIGHTS } from "./gpu.js";

const VS = `precision highp float; in vec3 position; uniform mat4 viewMatrix, projectionMatrix; uniform vec4 uB[3]; uniform vec4 uI[3]; out vec2 q; flat out int k; out vec3 X,Y,Z;
void main(){ k=int(position.z+.5); vec4 b=uB[k]; X=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]); Y=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); Z=vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]); q=position.xy*1.02; if(uI[k].x<.02){ gl_Position=vec4(2.,2.,2.,1.); return; } gl_Position=projectionMatrix*viewMatrix*vec4(b.xyz+(X*q.x+Y*q.y)*b.w,1.); }`;
const FS = `precision highp float; precision highp sampler2D; in vec2 q; flat in int k; in vec3 X,Y,Z; out vec4 o; uniform vec4 uI[3]; uniform sampler2D envT, atlasT; uniform float uN,uIn,uLit;
${LIGHTS}
vec3 env(vec3 w,float l){ w/=abs(w.x)+abs(w.y)+abs(w.z); vec2 p=w.y>=0.?w.xz:(1.-abs(w.zx))*vec2(w.x>=0.?1.:-1.,w.z>=0.?1.:-1.); return textureLod(envT,(p*uIn+.5*uN)/uN,l).rgb; }
float h1(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
void main(){ float m=length(q); vec4 I=uI[k]; if(m>1.||h1(gl_FragCoord.xy)>I.x) discard; float z=sqrt(1.-m*m), c=max(z,.03), F=.02+.98*pow(1.-c,5.); vec3 n=normalize(X*q.x+Y*q.y+Z*z), e=-Z;
  vec3 d=refract(e,n,.75), a=normalize(n-2.*dot(n,d)*d), w=refract(d,-a,1.333); if(dot(w,w)<.01) w=d; vec3 g=env(w,1.6)*vec3(.86,.95,.98)*(1.-.34*exp(-pow((c-.27)/.14,2.)));
  if(I.y<.995){ float t=mod(I.z,4.), s=floor(I.z*.25+.01); float w_=.28/(1.-.552*m*m); vec2 uv=(vec2(t,s)+.5+clamp(q*vec2(w_,-w_),-.48,.48))/vec2(4.,3.); vec3 p=E(min(textureLod(atlasT,uv,1.).rgb,1.))*uLit; g=mix(p,g,max(I.y,smoothstep(.865,.955,m))); }
  g=g*(1.-F)+env(reflect(e,n),1.5)*F; o=vec4(S(g),1.); }`;

export function createTwins({ valley, balls, tier }) {
  const g = new THREE.BufferGeometry(), a = [], ix = []; for (let i = 0; i < 3; i++) { a.push(-1, -1, i, 1, -1, i, 1, 1, i, -1, 1, i); ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); } g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(a), 3)); g.setIndex(ix);
  const u = { uB: { value: [0, 1, 2].map(() => new THREE.Vector4(0, -9, 0, 1)) }, uI: { value: [0, 1, 2].map(() => new THREE.Vector4()) }, envT: balls.u.envT, atlasT: { value: balls.atlas }, uN: { value: balls.panorama[0] }, uIn: { value: balls.panorama[1] }, uLit: { value: 3.2 } };
  const m = new THREE.Mesh(g, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: FS, uniforms: u, side: THREE.DoubleSide })); m.name = "twins"; m.frustumCulled = false; m.layers.set(2); m.userData.mirror = true; m.renderOrder = 1; if (tier !== "low" || true) valley.scene.add(m);
  return { object: m, u, set(three, open, k) { for (let i = 0; i < 3; i++) { const b = three[i]; if (!b) { u.uI.value[i].x = 0; continue; } u.uB.value[i].set(b.x, b.wy, b.z, b.r); u.uI.value[i].set(b.a * (b === open ? Math.max(0, 1 - k * 2) : 1), b.clear || 0, b.i, 0); } } };
}
