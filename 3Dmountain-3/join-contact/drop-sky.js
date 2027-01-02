/* 天空頁的水滴（2027-01-02 第三版，凝露光學加強版）：
   1. 零重力表面張力諧波（以多項式取代 atan，無分支切口瑕疵），分裂、打字、滑過時水滴自然呼吸律動；
   2. 邊緣微色散（R/G/B 折射率分離）與向陽焦散內弧，讓雲海倒影有真實水晶透鏡的清透感；
   3. 互動懸停光環（hover）：商務合作四顆水滴或主水滴靠近時，浮現細緻的軌道光圈與柔光暈（預乘 Alpha 單次繪製，無暗邊）。 */
const FS = `#version 300 es
precision highp float;uniform sampler2D Q,Z,Y;uniform vec3 eye;uniform float T;uniform vec2 S;uniform vec4 c0;uniform vec3 sk,gd;uniform float al0,am;uniform vec2 lum,ext;in vec2 v;out vec4 C;
const float N=.7502,NK=1.384;const vec2 LD=vec2(-.62,-.78);const vec3 WH=vec3(.82,.92,1.);
vec4 vz(vec2 p){vec2 i=floor(p),f=p-i;return textureLod(Z,(i+f*f*(3.-2.*f)+.5)*.00390625,0.);}
float vn(vec2 p){return vz(p).r;}
vec2 vn2(vec2 p){return vz(p).gb-.5;}
vec3 glass(vec3 c,vec2 m,float k,float z,vec2 n,vec3 bh,vec3 sk,vec3 gd,float s,float R,float fl,float nr,float far,float hov){
float lit=dot(m,LD),ga=smoothstep(.80,.995,k),ln=clamp(R*.0065,.8,3.2),bl=1.-fl;
float gy_=dot(c,vec3(.3,.59,.11));c=mix(c,gy_*vec3(.79,1.01,1.22),smoothstep(-.10,.05,c.r-c.b*.93)*(.72+.10*hov)*bl);
c*=mix(1.-.15*k*k,1.,fl);
c=mix(c,bh,ga*(.28+.62*nr)*(1.-.25*fl));
vec3 rf=vec3(2.*z*n,2.*z*z-1.);float F=(.02+.98*pow(1.-z,5.))*bl;
vec3 sky=mix(gd*.8,sk*1.14+.025,smoothstep(-.55,.75,-rf.y));c=mix(c,sky,min(.74,F*.96)*mix(.6,1.,nr));
float a1=exp(-pow((s-ln*1.1)/(ln*.9),2.)),a2=exp(-pow((s-ln*4.2)/(ln*1.8),2.)),rim=exp(-pow((k-.925)/.016,2.));
c*=1.-(1.-.6*far)*(.40*a2*(.55+.45*smoothstep(.3,-.9,lit))+.10*rim)*nr;
c+=WH*(a1*(.28+.64*smoothstep(-.35,1.,lit)+.36*smoothstep(.45,1.,-lit))*(.64+.14*hov)*mix(vec3(1.),sk*1.4+.35,.5))*nr*(1.-.72*far);
c+=(sk*.58+.11)*rim*(.12+.36*smoothstep(.0,1.,lit)+.16*smoothstep(.3,1.,-lit))*(1.+.25*hov)*nr;
float an=atan(m.x*LD.y-m.y*LD.x,lit),g0=smoothstep(.735,.872,k)*(1.-smoothstep(.884,.902,k)),cr=(1.-smoothstep(.28,.88,abs(an+.10)))*g0,
e2=(1.-smoothstep(.0,.25,abs(an-1.02)))*g0;
c+=vec3(.86,.95,1.)*(cr*cr*.36+cr*.38+e2*e2*.32)*(1.+.22*hov)*bl*(.75+.25*nr);
float ge=smoothstep(.08,1.,-lit),gath=ge*ge*exp(-pow((k-.855)/.088,2.));
c+=vec3(.56,.83,.97)*gath*(.34+.20*hov+.18*vn(vec2((3.14159-abs(an))*7.,k*13.-T*.22)))*mix(1.,.5,fl);
vec2 sp=(m*k-LD*.43)*R;float q=length(sp)/max(R*.030,1.2);c+=vec3(.96,.99,1.)*(exp(-q*q*1.55)*.98+exp(-q*1.2)*.22)*bl*nr;
vec2 sp2=(m*k+LD*.74)*R;float q2=length(sp2)/max(R*.055,1.8);c+=vec3(.72,.91,1.)*exp(-q2*q2*1.4)*(.22+.18*hov)*bl*nr;
return c;}

void main(){
vec2 P=vec2(v.x,1.-v.y)*S,o=P-c0.xy;float R=c0.z,l0=length(o);vec2 m=o/max(l0,1e-3);
float hov=ext.x,wob=ext.y,ph=c0.w;
/* 無切口諧波輪廓：二階與三階毛細張力振盪 */
float c2=m.x*m.x-m.y*m.y,s2=2.*m.x*m.y,c3=m.x*(m.x*m.x-3.*m.y*m.y),s3=m.y*(3.*m.x*m.x-m.y*m.y);
float harm=(c2*sin(T*1.32+ph)+s2*cos(T*1.18-ph*.7))*.58+(c3*cos(T*1.84+ph*1.4)-s3*sin(T*1.62+ph))*.34;
float Rw=R*(1.+harm*(.0042+.015*wob+.008*hov));
float k=l0/Rw,fw=max(fwidth(k),1e-4);if(k>1.28+fw)discard;
/* 水滴外圍的軌道細光圈與懸停背光暈 */
float lit=dot(m,LD),haloA=hov+.14*wob;
vec3 halo=vec3(0.);
if(haloA>.002&&k>.96){
  float rr=1.115+.022*hov,rw=max(fw*1.35,.0065),ring=exp(-pow((k-rr)/rw,2.));
  float bead=.5+.5*(m.x*cos(T*1.15+ph)+m.y*sin(T*1.15+ph));
  float arc=.32+.46*smoothstep(-.4,1.,lit)+.28*smoothstep(.2,1.,-lit)+.34*pow(bead,6.);
  float glow=exp(-max(k-1.,0.)*9.5)*(.10+.16*hov);
  halo=(vec3(.74,.91,1.)*ring*arc*(.72*hov+.08*wob)+vec3(.58,.82,.98)*glow*haloA)*smoothstep(1.28,1.01,k);
}
float al=clamp((1.-k)/fw+.5,0.,1.);
if(al<.001){if(dot(halo,halo)<1e-6)discard;C=vec4(halo*al0,0.);return;}
float kc=min(k,.9988),z=sqrt(1.-kc*kc);vec2 n=m*kc;n+=vn2(n*2.1+vec2(T*.40,-T*.30)+ph)*am*z;
float kk=min(length(n),.9988);vec2 mm=n/max(kk,1e-4),e=c0.xy/S;e.y=1.-e.y;
vec2 off=vec2(-mm.x,mm.y)*kk*(.5+.5*kk*kk)*vec2(S.x>S.y?.40:.62,.46);
vec2 ex=dFdx(e+off),ey=dFdy(e+off);
vec3 w;
if(eye.z>.5){
  vec2 ey0=eye.xy+vec2(-mm.x,-mm.y)*kk*(.5+.5*kk*kk)*vec2(S.x>S.y?.34:.50,.42);
  ey0=1.-abs(1.-abs(ey0));w=textureGrad(Y,ey0,ex*.9,ey*.9).rgb*1.16;
}else{
  /* 邊緣光學色散：中心純淨，靠近球面邊緣浮現極細微的稜鏡折射層次 */
  float dp=(.013+.011*hov)*kk*kk;
  vec2 eG=1.-abs(1.-abs(e+off)),eR=1.-abs(1.-abs(e+off*(1.-dp))),eB=1.-abs(1.-abs(e+off*(1.+dp)));
  vec3 acc=vec3(0.);
  for(int i=0;i<4;i++){vec2 s=vec2(i&1,i>>1)*.5-.25,j=(ex*s.x+ey*(s.y+s.x*.5))*1.45;acc+=textureGrad(Q,eG+j,ex*.5,ey*.5).rgb*.25;}
  float rCh=mix(acc.r,textureGrad(Q,eR,ex*.6,ey*.6).r,.78);
  float bCh=mix(acc.b,textureGrad(Q,eB,ex*.6,ey*.6).b,.78);
  w=vec3(rCh,acc.g,bCh);
}
w=mix(vec3(dot(w,vec3(.3,.59,.11))),w,.92)*(lum.x+.06*hov);w+=pow(max(w,0.),vec3(2.85))*(lum.y+.12*hov);
vec2 pb=(c0.xy+m*Rw*(1.+(1.-kc)*3.6))/S;pb.y=1.-pb.y;vec3 bh=texture(Q,clamp(pb,0.,1.)).rgb;
vec3 col=glass(w,m,kk,z,n,bh,sk,gd,(1.-kc)*Rw,Rw,0.,1.,0.,hov);
C=vec4((col*al+halo*(1.-.45*al))*al0,al*al0);}`, VS = `#version 300 es
uniform vec4 c0;uniform vec2 S;out vec2 v;void main(){vec2 a=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.,p=(c0.xy+a*(c0.z*1.30+6.))/S;v=vec2(p.x,1.-p.y);gl_Position=vec4(v*2.-1.,0.,1.);}`;
export function drops(gl) {
  const p = gl.createProgram(), L = [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].map(([k, s]) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); return o; }); gl.linkProgram(p); let u = null; const vao = gl.createVertexArray();
  const noise = gl.createTexture(), a = new Uint8Array(262144); let i = 7; for (let d = 0; d < a.length; d++) { i = (Math.imul(i ^ i >>> 15, 2246822519) + 1013904223) | 0; a[d] = (i ^ i >>> 13) >>> 8; }
  gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, noise); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, 256, 256); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 256, 256, gl.RGBA, gl.UNSIGNED_BYTE, a); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  return { program: p, noise, draw(tex, S, T, list, sk, gd, am = .045, lum = [1.04, .45]) {
    if (!u) { if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(L.map(o => gl.getShaderInfoLog(o)).join("")); u = {}; for (const k of ["Q", "Z", "T", "S", "c0", "sk", "gd", "al0", "Y", "eye", "am", "lum", "ext"]) u[k] = gl.getUniformLocation(p, k); }
    gl.useProgram(p); gl.bindVertexArray(vao); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, tex); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, noise); gl.uniform1i(u.Q, 6); gl.uniform1i(u.Z, 7); gl.uniform1i(u.Y, 5); gl.uniform1f(u.T, T); gl.uniform2fv(u.S, S); gl.uniform1f(u.am, am); gl.uniform2fv(u.lum, lum); gl.uniform3fv(u.sk, sk); gl.uniform3fv(u.gd, gd); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    list.forEach((d, n) => { if (d[2] < 1 || d[3] < .004) return; gl.uniform4f(u.c0, d[0], d[1], d[2], n * 7); gl.uniform1f(u.al0, d[3]); gl.uniform2f(u.ext, d[5] || 0, d[6] || 0); const s = d[4]; gl.uniform3f(u.eye, s ? s.eye[0] : 0, s ? s.eye[1] : 0, s ? 1 : 0); if (s) { gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, s.tex); } gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }); gl.disable(gl.BLEND); gl.bindVertexArray(null);
  } };
}
