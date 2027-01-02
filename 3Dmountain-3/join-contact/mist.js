/* 穿雲（2027-01-02）：鏡頭真的經過雲裡面的那一下。濃的地方亮、薄的地方先透出後面，往上飛雲就往下流，往下飛就反過來。
   kit ＝ kit.js 或 land.js 給的小工具，unit ＝ 雲的圖（黑白）放在第幾個貼圖位置 */
const FS = `#version 300 es
precision highp float;in vec2 v;out vec4 C;uniform sampler2D cloud;uniform vec4 mist;uniform vec2 S;   // mist：x 多濃 y 走到哪 z 亮度
void main(){vec2 q=v*vec2(S.x/S.y,1.)*.5;float y=mist.y;
float a=textureLod(cloud,q*vec2(.060,.085)+vec2(.33,.34-y*.05),4.).r,b=textureLod(cloud,q*vec2(.135,.19)+vec2(.64,.58-y*.12),3.2).r,c=textureLod(cloud,q*vec2(.31,.42)+vec2(.50,.50-y*.15),2.).r,d=textureLod(cloud,q*vec2(.53,.66)+vec2(.50,.50-y*.24),1.5).r;
float s=a*.95+b*.60+c*.28,n=s+d*.16,t=.98-mist.x*1.16,al=smoothstep(t,t+.34,n+.10*v.y);al=al*al*(3.-2.*al);
vec3 k=mix(vec3(.56,.655,.755),vec3(.935,.955,.972),smoothstep(.18,1.05,s+.16*v.y+d*.05))*mist.z;
k+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;C=vec4(k,al);}`;
export function mist(gl, begin, set) { const q = begin(FS); return { q, draw(S, m, empty) { if (m[0] < .004) return; gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(empty); gl.useProgram(q.p); set(q, { S, mist: [m[0], m[1], m[2] ?? 1, 0] }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); } }; }
