import*as THREE from"three";const Q=new URLSearchParams(location.search),state={stage:"off",errors:[],k:0,pose:0,dev:0,dive:0,liveHidden:!1,tris:0,buildMs:0},api=window.__FALLS_PLATE__={state},REDUCED=matchMedia("(prefers-reduced-motion: reduce)").matches,tune={on:!0,life:Q.get("fallsPlateLife")==="0"?0:1,curtain:1,streaks:1,mist:1,pool:1,band:1,speed:1,soft:.35,poseIn:4.2,poseOut:9,fade:.45,hideLive:!0,pull:1};api.tune=tune;const waitFor=(fn,ms)=>new Promise((res,rej)=>{const t0=performance.now(),tick=()=>{let v=null;try{v=fn()}catch{}if(v)return res(v);if(performance.now()-t0>ms)return rej(new Error("timeout"));setTimeout(tick,200)};tick()}),clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),sstep=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};function noiseTexture(){const d=new Uint8Array(262144),hash=(x,y,p,s)=>{x=(x%p+p)%p,y=(y%p+p)%p;let h=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(p,982451653)+Math.imul(s,2246822519);return h=Math.imul(h^h>>>13,1274126177),((h^h>>>16)>>>0)/4294967295},vn=(x,y,p,s)=>{const i=Math.floor(x),j=Math.floor(y),fx=x-i,fy=y-j,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);return(hash(i,j,p,s)*(1-u)+hash(i+1,j,p,s)*u)*(1-v)+(hash(i,j+1,p,s)*(1-u)+hash(i+1,j+1,p,s)*u)*v},fbm=(x,y,ps,s)=>{let a=.55,t2=0,sum=0;for(const p of ps)sum+=a*vn(x/256*p,y/256*p,p,s),t2+=a,a*=.5;return sum/t2};for(let y=0;y<256;y++)for(let x=0;x<256;x++){const k=(y*256+x)*4;d[k]=Math.round(255*vn(x/256*32,y/256*32,32,1)),d[k+1]=Math.round(255*vn(x/256*32,y/256*32,32,2)),d[k+2]=Math.round(255*fbm(x,y,[16,32],3)),d[k+3]=Math.round(255*fbm(x,y,[8,16,32,64],4))}const t=new THREE.DataTexture(d,256,256,THREE.RGBAFormat,THREE.UnsignedByteType);return t.wrapS=t.wrapT=THREE.RepeatWrapping,t.magFilter=THREE.LinearFilter,t.minFilter=THREE.LinearMipmapLinearFilter,t.generateMipmaps=!0,t.needsUpdate=!0,t}const loadTex=url=>new Promise((res,rej)=>new THREE.TextureLoader().load(url,t=>res(t),void 0,()=>rej(new Error("could not load "+url)))),VS=`
attribute vec3 aCard;
uniform mat4 uProjPV;
varying vec4 vProj;
void main(){
  vec4 w = modelMatrix * vec4(position, 1.0);
  vProj = uProjPV * w;
  vec4 c = projectionMatrix * viewMatrix * w;
  vec4 k = projectionMatrix * viewMatrix * modelMatrix * vec4(aCard, 1.0);
  c.z = clamp(k.z / k.w, -1.0, 1.0) * c.w;     /* depth of a flat card just above the plateau: covers the land, stays behind what stands up */
  gl_Position = c;
}`,COMMON=`
uniform sampler2D tPlate, tReg, tNoise;
uniform vec4 uRect;      /* plate rect in picture px: x0, y0, 1/w, 1/h */
uniform vec4 uPage;      /* projector page px w, h; picture offset x, y */
uniform float uOpacity;
varying vec4 vProj;
vec2 pictPx(){ vec2 ndc = vProj.xy / vProj.w; return vec2((ndc.x * .5 + .5) * uPage.x - uPage.z, (.5 - ndc.y * .5) * uPage.y - uPage.w); }
`,FS=`${COMMON}
uniform float uTime, uSoft;
uniform vec4 uLife;      /* curtain, mist, pool, band */
uniform vec2 uLife2;     /* streaks, speed */
uniform vec2 uFan;       /* picture px the pool's foam fans out from (behind the far curtain) */
uniform vec2 uCal;       /* x > 0.5: write the flat value y (calibration captures only) */
/* noise read in picture px: feature size (px) and velocity (px / s); one lattice cell of the noise = 1/32 of the texture */
float N(vec2 p, vec2 feat, vec2 vel, float t){ return texture2D(tNoise, (p - vel * t) / (feat * 32.0)).r; }
float Ng(vec2 p, vec2 feat, vec2 vel, float t){ return texture2D(tNoise, (p - vel * t) / (feat * 32.0)).g; }
vec4 Nall(vec2 p, vec2 feat, vec2 vel, float t){ return texture2D(tNoise, (p - vel * t) / (feat * 32.0)); }
void main(){
  vec2 pict = pictPx();
  vec2 uv = (pict - uRect.xy) * uRect.zw;
  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) discard;
  float a = texture2D(tPlate, uv).a * uOpacity;
  if (a < 0.002) discard;
  vec4 R = texture2D(tReg, uv) * vec4(uLife.x, uLife.z, uLife.y, uLife.w);   /* curtain, pool, plume, band */
  float t = uTime * uLife2.y;
  vec2 px = uRect.zw;
  /* the curtain: each column falls at its own pace (a slow per-column speed), two phases half a cycle apart, cross-faded */
  float colSpeed = 0.75 + 0.5 * N(vec2(pict.x, 0.0), vec2(9.0, 1000.0), vec2(0.0), 0.0);
  vec2 fan = normalize(pict - uFan + vec2(0.0, 1e-3));
  float ph0 = fract(t * 1.35), ph1 = fract(t * 1.35 + 0.5);
  float w0 = 1.0 - abs(2.0 * ph0 - 1.0);
  vec2 flow = vec2(0.0, 18.0 * colSpeed) * R.r + fan * 5.0 * R.g + vec2(0.0, 5.0) * R.a;
  /* the plume: a slow churn (warp), breathing */
  vec4 m1 = Nall(pict, vec2(24.0, 16.0), vec2(3.0, -5.0), t);
  vec2 warp = (m1.gb - 0.5) * 8.0 * R.b;
  vec2 u0 = uv + (warp - flow * (ph0 - 0.5)) * px, u1 = uv + (warp - flow * (ph1 - 0.5)) * px;
  vec3 col = texture2D(tPlate, u0, uSoft).rgb * w0 + texture2D(tPlate, u1, uSoft).rgb * (1.0 - w0);
  float lum = sqrt(max(dot(col, vec3(0.2126, 0.7152, 0.0722)), 0.0));   /* ~ display brightness (col is linear light) */
  /* curtain: soft falling streaks (white water slides down) + slow pulses of brightness running down */
  float s = N(pict, vec2(2.6, 42.0), vec2(0.0, 46.0 * colSpeed), t);
  float s2 = Ng(pict + vec2(37.0, 11.0), vec2(1.8, 26.0), vec2(0.0, 62.0 * colSpeed), t);
  float streak = smoothstep(0.58, 0.9, s) * 0.7 + smoothstep(0.62, 0.95, s2) * 0.5;
  col += vec3(0.76, 0.89, 0.93) * streak * 0.13 * uLife2.x * R.r * (0.35 + 0.65 * smoothstep(0.3, 0.75, lum));
  float pulse = N(pict, vec2(34.0, 22.0), vec2(0.0, 40.0), t);
  col *= 1.0 + R.r * 0.09 * (pulse - 0.5);
  /* plume: billows rising and rolling, and a slow breath */
  float bil = Nall(pict, vec2(20.0, 13.0), vec2(4.0, -7.0), t).a * 0.6 + Nall(pict + vec2(91.0, 7.0), vec2(9.0, 6.0), vec2(-3.0, -10.0), t).a * 0.4;
  float breath = 0.5 + 0.5 * sin(uTime * 0.55 + pict.x * 0.011 - pict.y * 0.004);
  col = mix(col, vec3(0.79, 0.87, 0.89), R.b * (0.07 + 0.09 * breath) * smoothstep(0.42, 0.78, bil));
  col *= 1.0 + R.b * 0.04 * (breath - 0.5);
  /* pool: foam shimmer drifting out from the falls */
  float sh = N(pict, vec2(3.2, 2.2), fan * 9.0, t);
  float foam = smoothstep(0.4, 0.78, lum);
  col *= 1.0 + R.g * (sh - 0.5) * 0.2 * (0.35 + foam);
  /* the water before the lip: riffles moving to the edge */
  float rp = Ng(pict, vec2(5.0, 1.8), vec2(0.0, 9.0), t);
  col *= 1.0 + R.a * (rp - 0.5) * 0.16;
  if (uCal.x > 0.5) col = vec3(uCal.y);
  gl_FragColor = vec4(col, a);
}`,FS_DEPTH=`${COMMON}
void main(){
  vec2 uv = (pictPx() - uRect.xy) * uRect.zw;
  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) discard;
  if (texture2D(tPlate, uv).a * uOpacity < 0.6) discard;
  gl_FragColor = vec4(0.0);
}`;async function start(){state.stage="waiting for the view";const A=await waitFor(()=>{const a=window.__FLOW2_FOREST_ATLAS__;return a&&a.state&&a.state.ready&&a.studio?a:null},24e4),V=A.studio,atlas=A.scene,falls=V.falls;if(!falls||!falls.shape){state.stage="no falls on this page (?falls=0): plate off";return}const scene=atlas.scene||V.studio.skyDome.parent,base=new URL("./assets/",import.meta.url),meta=await fetch(new URL("plate.json",base),{cache:"no-cache"}).then(r=>{if(!r.ok)throw new Error("plate.json "+r.status);return r.json()}),ver="?v="+encodeURIComponent(meta.at||"1"),[plateTex,regTex]=await Promise.all([loadTex(new URL("plate.webp"+ver,base).href),loadTex(new URL("regions.png"+ver,base).href)]);for(const t of[plateTex,regTex])t.flipY=!1,t.colorSpace=THREE.NoColorSpace,t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping,t.generateMipmaps=!0,t.minFilter=THREE.LinearMipmapLinearFilter,t.magFilter=THREE.LinearFilter,t.needsUpdate=!0;plateTex.colorSpace=THREE.SRGBColorSpace,plateTex.anisotropy=4;const P=meta.projector,PW=P.page[0],PH=P.page[1],OX=P.offset[0],OY=P.offset[1],view=new THREE.Matrix4().fromArray(P.vi),PV=new THREE.Matrix4().fromArray(P.pr).clone().multiply(view),inv=PV.clone().invert(),camWorld=view.clone().invert(),origin=new THREE.Vector3().setFromMatrixPosition(camWorld),fwd=new THREE.Vector3(0,0,-1).transformDirection(camWorld),t0=performance.now(),S=falls.shape,WY=S.waterY,PY=S.poolY,sdF=S.fn&&typeof S.fn.gorgeSd=="function"?S.fn.gorgeSd:(()=>{const o=S.outline,n=o.length;return(x,z)=>{let d=1e9,inside=!1;for(let i=0,j=n-1;i<n;j=i++){const[xi,zi]=o[i],[xj,zj]=o[j];zi>z!=zj>z&&x<(xj-xi)*(z-zi)/(zj-zi)+xi&&(inside=!inside);const ex=xi-xj,ez=zi-zj,l=ex*ex+ez*ez||1,k2=clamp(((x-xj)*ex+(z-zj)*ez)/l);d=Math.min(d,Math.hypot(x-xj-ex*k2,z-zj-ez*k2))}return inside?-d:d}})(),[X0,Y0,X1,Y1]=meta.rect,STEP=4,nx=Math.ceil((X1-X0)/STEP)+1,ny=Math.ceil((Y1-Y0)/STEP)+1,T=new Float32Array(nx*ny),TC=new Float32Array(nx*ny),dirs=new Float32Array(nx*ny*3),q=new THREE.Vector3;for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const px=Math.min(X0+i*STEP,X1),py=Math.min(Y0+j*STEP,Y1);q.set((px+OX)/PW*2-1,1-(py+OY)/PH*2,1).applyMatrix4(inv).sub(origin).normalize();const k2=j*nx+i;dirs[k2*3]=q.x,dirs[k2*3+1]=q.y,dirs[k2*3+2]=q.z;const at=y=>(y-origin.y)/q.y,X=t2=>origin.x+q.x*t2,Z=t2=>origin.z+q.z*t2,t1=at(WY);let t=t1;if(q.y<-1e-4&&sdF(X(t1),Z(t1))<0){const t2=at(PY);if(sdF(X(t2),Z(t2))<=0)t=t2;else{let a=t1,b=t2;for(let s=0;s<18;s++){const m=(a+b)/2;sdF(X(m),Z(m))<0?a=m:b=m}t=(a+b)/2}}T[k2]=q.y<-1e-4?t:t1,TC[k2]=t1}const blur=(src,r)=>{const tmp=new Float32Array(src.length),out=new Float32Array(src.length);for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){let s=0,c=0;for(let d=-r;d<=r;d++){const ii=i+d;ii<0||ii>=nx||(s+=src[j*nx+ii],c++)}tmp[j*nx+i]=s/c}for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){let s=0,c=0;for(let d=-r;d<=r;d++){const jj=j+d;jj<0||jj>=ny||(s+=tmp[jj*nx+i],c++)}out[j*nx+i]=s/c}return out},Ts=blur(blur(T,3),3),pos=new Float32Array(nx*ny*3),card=new Float32Array(nx*ny*3),writeCard=pull=>{for(let k2=0;k2<nx*ny;k2++){const tc=TC[k2]-pull;for(let c=0;c<3;c++)card[k2*3+c]=origin.getComponent(c)+dirs[k2*3+c]*tc}};for(let k2=0;k2<nx*ny;k2++)for(let c=0;c<3;c++)pos[k2*3+c]=origin.getComponent(c)+dirs[k2*3+c]*Ts[k2];writeCard(tune.pull);const idx=new Uint32Array((nx-1)*(ny-1)*6);for(let j=0,k2=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const a=j*nx+i,b=a+1,c=a+nx,d=c+1;idx[k2++]=a,idx[k2++]=c,idx[k2++]=b,idx[k2++]=b,idx[k2++]=c,idx[k2++]=d}const geo=new THREE.BufferGeometry;geo.setAttribute("position",new THREE.BufferAttribute(pos,3));const cardAttr=new THREE.BufferAttribute(card,3);geo.setAttribute("aCard",cardAttr),geo.setIndex(new THREE.BufferAttribute(idx,1)),geo.computeBoundingSphere(),state.tris=idx.length/3,state.grid=[nx,ny],state.buildMs=Math.round(performance.now()-t0);const U={tPlate:{value:plateTex},tReg:{value:regTex},tNoise:{value:noiseTexture()},uRect:{value:new THREE.Vector4(X0,Y0,1/(X1-X0),1/(Y1-Y0))},uPage:{value:new THREE.Vector4(PW,PH,OX,OY)},uProjPV:{value:PV},uOpacity:{value:0},uTime:{value:0},uSoft:{value:tune.soft},uLife:{value:new THREE.Vector4(1,1,1,1)},uLife2:{value:new THREE.Vector2(1,1)},uFan:{value:new THREE.Vector2(meta.fan?meta.fan[0]:830,meta.fan?meta.fan[1]:230)},uCal:{value:new THREE.Vector2(0,0)}};api.uniforms=U;const mat=new THREE.ShaderMaterial({uniforms:U,vertexShader:VS,fragmentShader:FS,transparent:!0,depthTest:!0,depthWrite:!1,toneMapped:!1,side:THREE.DoubleSide}),depthMat=new THREE.ShaderMaterial({uniforms:U,vertexShader:VS,fragmentShader:FS_DEPTH,transparent:!0,depthTest:!0,depthWrite:!0,colorWrite:!1,toneMapped:!1,side:THREE.DoubleSide}),plate=new THREE.Mesh(geo,mat),plateDepth=new THREE.Mesh(geo,depthMat);plate.name="FALLS-PLATE picture",plateDepth.name="FALLS-PLATE depth card",plate.frustumCulled=plateDepth.frustumCulled=!1,plate.renderOrder=meta.renderOrder??6,plateDepth.renderOrder=plate.renderOrder+.5,plate.visible=plateDepth.visible=!1;const group=new THREE.Group;group.name="FALLS-PLATE",group.add(plate,plateDepth),scene.add(group),api.group=group,api.material=mat;const cam=atlas.camera,cf=new THREE.Vector3;let k=0,last=performance.now(),clock=0;const apply=()=>{U.uSoft.value=+tune.soft||0;const L=REDUCED?0:+tune.life||0;U.uLife.value.set(L*tune.curtain,L*tune.mist,L*tune.pool,L*tune.band),U.uLife2.value.set(+tune.streaks||0,Math.max(0,+tune.speed||0)),Math.abs((+tune.pull||0)-(cardAttr.__pull??-1))>1e-4&&(writeCard(+tune.pull||0),cardAttr.__pull=+tune.pull||0,cardAttr.needsUpdate=!0)};apply();const frame=()=>{const now=performance.now(),dt=Math.min(.1,Math.max(0,(now-last)/1e3));last=now,clock+=dt,cam.getWorldDirection(cf);const ang=Math.acos(clamp(cf.dot(fwd),-1,1))*180/Math.PI,off=cam.position.distanceTo(origin)/Math.max(1,origin.length())*180/Math.PI,dev=Math.max(ang,off),pose=1-sstep(+tune.poseIn,Math.max(+tune.poseIn+.1,+tune.poseOut),dev),D=window.__FLOW2_LAKE_DIVE__,dive=Math.max(+(atlas.zoom||0),+(D&&D.state&&D.state.t)||0),lattice=atlas.uniforms?.uLattice?.value>.35,want=tune.on&&!lattice?pose*(1-sstep(0,.05,dive)):0;k=want<k?want:k+(want-k)*(1-Math.exp(-dt/Math.max(.05,+tune.fade))),want===1&&k>.995&&(k=1);const show=k>.002;plate.visible=show,plateDepth.visible=show&&k>.985,U.uOpacity.value=k,U.uTime.value=clock;const hide=!!tune.hideLive&&k>=.999;falls.group.visible===hide&&(falls.group.visible=!hide),state.k=+k.toFixed(3),state.pose=+pose.toFixed(3),state.dev=+dev.toFixed(2),state.dive=+dive.toFixed(3),state.liveHidden=hide},update=V.update;V.update=function(){const r=update.apply(this,arguments);try{frame()}catch(e){state.errors.length<5&&state.errors.push(String(e.message||e))}return r};const renderer=window.__MONTIS_STUDY__?.renderer;if(renderer)try{plate.visible=plateDepth.visible=!0;const c=new THREE.PerspectiveCamera;renderer.compileAsync?await renderer.compileAsync(group,c,scene):renderer.compile(group,c,scene);for(const mm of[mat,depthMat]){const pr=renderer.properties.get(mm).currentProgram;if(pr&&(pr.getUniforms(),pr.diagnostics&&pr.diagnostics.runnable===!1))throw new Error("plate program failed")}}catch(e){throw group.removeFromParent(),V.update=update,falls.group.visible=!0,e}finally{plate.visible=plateDepth.visible=!1}api.apply=apply,api.setOn=v=>(tune.on=!!v,tune.on),state.stage="ready",state.meta={at:meta.at,rect:meta.rect,shape:S.version},window.__FLOW2_PANEL__?.add({id:"falls-plate",title:"\u7011\u5E03\u7167\u7247\u6295\u5F71",tune,rows:[["\u7167\u7247\u6295\u5F71\uFF08\u95DC\uFF1D\u5373\u6642 3D \u7011\u5E03\uFF09","on","checkbox"],["\u7167\u7247\u4E0B\u85CF\u8D77 3D \u7011\u5E03","hideLive","checkbox"],["\u2014 \u52D5\u614B \u2014"],["\u6574\u9AD4\u52D5\u614B","life",0,2,.01],["\u6C34\u5E55\u6D41\u52D5","curtain",0,2,.01],["\u6C34\u5E55\u7D30\u6D41\u5149","streaks",0,3,.01],["\u6C34\u9727\u547C\u5438","mist",0,2,.01],["\u6F6D\u9762\u6CE1\u6CAB","pool",0,2,.01],["\u7011\u9802\u6C34\u9762","band",0,2,.01],["\u901F\u5EA6","speed",0,3,.01],["\u2014 \u67D4\u548C / \u9032\u51FA \u2014"],["\u67D4\u5316\uFF08mip bias\uFF09","soft",0,2,.01],["\u958B\u59CB\u6DE1\u51FA\uFF08\u504F\u96E2\u5EA6\uFF09","poseIn",.5,15,.1],["\u5B8C\u5168\u6DE1\u51FA\uFF08\u504F\u96E2\u5EA6\uFF09","poseOut",1,30,.1],["\u6DE1\u5165\u79D2\u6578","fade",.05,2,.01],["\u6DF1\u5EA6\u5361\u7247\u524D\u79FB","pull",0,3,.01]],onChange:apply})}Q.get("fallsPlate")==="1"&&start().catch(e=>{state.stage="failed",state.errors.push(String(e&&e.message||e)),console.warn("[falls-plate] left out, the live falls stay:",e)});