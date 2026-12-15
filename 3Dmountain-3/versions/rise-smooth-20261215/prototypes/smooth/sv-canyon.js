(()=>{"use strict";const html=document.documentElement,Q=new URLSearchParams(location.search);if(!html.hasAttribute("data-sv"))return;const SW={svMsaa:Q.get("svMsaa")!=="0",svBake:Q.get("svBake")!=="0",svWall:Q.get("svWall")!=="0",svRelief:Q.get("svRelief")!=="0",svMlod:Q.get("svMlod")!=="0",svMirror:Q.get("svMirror")==="1",svPost:Q.get("svPost")==="1"||Q.get("svPost")==="2"},post={on:SW.svPost,mode:Q.get("svPost")==="2"?2:3,stage:"waiting",merged:0,separate:0,why:"",compiled:!1},api=window.__SV_CANYON__={switches:SW,post},host=window.__FLOW2_FINE_JOURNEY__||={},before=host.attach;host.attach=function(h={}){try{return before?.call(this,h)}finally{try{SW.svPost&&install(h)}catch(e){post.stage="failed: "+(e?.message||e)}}};const isOutput=p=>p&&p.uniforms&&p.uniforms.toneMappingExposure&&p.fsQuad&&"_outputColorSpace"in p,isGrain=p=>p&&p.uniforms&&p.uniforms.uGrade&&p.uniforms.uAmount&&p.uniforms.uSize&&p.uniforms.uSpeed&&p.uniforms.uTime,isEdge=p=>p&&p.uniforms&&p.uniforms.uTexel&&p.uniforms.uCore&&p.uniforms.uOver&&p.uniforms.uAmount;function install({THREE,composer,renderer}){if(!THREE||!composer||!renderer||composer.__svPost){post.stage="no composer";return}composer.__svPost=!0;let out=null,grain=null,edge=null,mat=null,quad=null,defKey="";const find=()=>(out||=composer.passes.find(isOutput)||null,grain||=composer.passes.find(isGrain)||null,edge||=composer.passes.find(isEdge)||null,out&&grain),build=()=>{const gd=grain.material.defines||{},gfs=grain.material.fragmentShader,ga=gfs.indexOf("uniform vec4 uGrade;"),gb=gfs.indexOf("void main(){"),lungeAt=gfs.indexOf("vec4 lungeShutter(");if(ga<0||gb<0)throw new Error("grain shader changed");let helpers=gfs.slice(ga,lungeAt>ga&&lungeAt<gb?lungeAt:gb);const m=gfs.slice(gb).match(/#if MOBILE_RENDER == 0([\s\S]*?)#endif/);if(!m||!/gl_FragCoord\.xy/.test(m[1]))throw new Error("grain body changed");const grainBody=m[1].replace(/gl_FragCoord\.xy/g,"fc"),efs=edge?edge.material.fragmentShader:"";if(edge&&!/d=sign\(d\)\*max\(abs\(d\)-uCore,0\.\);/.test(efs))throw new Error("edge shader changed");const fragmentShader=`#define varying in
layout(location = 0) out highp vec4 pc_fragColor;
#define gl_FragColor pc_fragColor
#define texture2D texture
precision highp float;
uniform sampler2D tDiffuse;
#include <tonemapping_pars_fragment>
#include <colorspace_pars_fragment>
uniform float uAmount,uSize,uSpeed,uTime;
uniform vec2 uTexel,uPx;uniform float uEAmount,uECore,uEOver;
varying vec2 vUv;
${helpers}
vec4 svH(vec4 v){return vec4(unpackHalf2x16(packHalf2x16(v.rg)),unpackHalf2x16(packHalf2x16(v.ba)));}
vec4 svOut(vec2 uv){
  vec4 o=texture2D(tDiffuse,uv);
  #ifdef LINEAR_TONE_MAPPING
  o.rgb=LinearToneMapping(o.rgb);
  #elif defined(REINHARD_TONE_MAPPING)
  o.rgb=ReinhardToneMapping(o.rgb);
  #elif defined(CINEON_TONE_MAPPING)
  o.rgb=CineonToneMapping(o.rgb);
  #elif defined(ACES_FILMIC_TONE_MAPPING)
  o.rgb=ACESFilmicToneMapping(o.rgb);
  #elif defined(AGX_TONE_MAPPING)
  o.rgb=AgXToneMapping(o.rgb);
  #elif defined(NEUTRAL_TONE_MAPPING)
  o.rgb=NeutralToneMapping(o.rgb);
  #endif
  #ifdef SRGB_TRANSFER
  o=sRGBTransferOETF(o);
  #endif
  return svH(o);
}
vec4 svGrain(vec2 uv,vec2 fc){
  vec4 c=svOut(uv);
  c.rgb=fiGrade(c.rgb);
  #if MOBILE_RENDER == 0
${grainBody}
  #endif
  return svH(c);
}
void main(){
  vec2 fc=gl_FragCoord.xy;
  vec4 c=svGrain(vUv,fc);
  #if SV_EDGE == 1
  vec2 hi2=uPx-.5;
  vec3 n=svGrain(vUv+vec2(0.,uTexel.y),min(fc+vec2(0.,1.),hi2)).rgb,s=svGrain(vUv-vec2(0.,uTexel.y),max(fc-vec2(0.,1.),vec2(.5))).rgb;
  vec3 e=svGrain(vUv+vec2(uTexel.x,0.),min(fc+vec2(1.,0.),hi2)).rgb,w=svGrain(vUv-vec2(uTexel.x,0.),max(fc-vec2(1.,0.),vec2(.5))).rgb;
  vec3 lo=min(c.rgb,min(min(n,s),min(e,w))),hi=max(c.rgb,max(max(n,s),max(e,w)));
  vec3 d=c.rgb-(n+s+e+w)*.25;
  d=sign(d)*max(abs(d)-uECore,0.);
  gl_FragColor=vec4(clamp(c.rgb+d*uEAmount,lo-uEOver,hi+uEOver),c.a);
  #else
  gl_FragColor=c;
  #endif
}`,U={tDiffuse:{value:null},toneMappingExposure:out.uniforms.toneMappingExposure,uAmount:grain.uniforms.uAmount,uSize:grain.uniforms.uSize,uSpeed:grain.uniforms.uSpeed,uTime:grain.uniforms.uTime,uGrade:grain.uniforms.uGrade,uTexel:edge?edge.uniforms.uTexel:{value:new THREE.Vector2(1,1)},uPx:{value:new THREE.Vector2(1,1)},uEAmount:edge?edge.uniforms.uAmount:{value:0},uECore:edge?edge.uniforms.uCore:{value:0},uEOver:edge?edge.uniforms.uOver:{value:0}};mat=new THREE.RawShaderMaterial({name:"SV post merge",uniforms:U,vertexShader:`#define attribute in
#define varying out
#define texture2D texture
`+out.material.vertexShader,fragmentShader,defines:{},glslVersion:THREE.GLSL3}),mat.depthTest=!1,mat.depthWrite=!1,quad=new out.fsQuad.constructor(mat),post.stage="built"},syncDefines=withEdge=>{const d={...grain.material.defines||{},...out.material.defines||{},SV_EDGE:withEdge?1:0},k=JSON.stringify(d);k!==defKey&&(defKey=k,mat.defines=d,mat.needsUpdate=!0)};let active=null;const run=composer.render;composer.render=function(...args){if(!post.on||post.prewarm!=="ready"||!find())return post.separate++,run.apply(this,args);if(!mat)try{build()}catch(e){return post.on=!1,post.stage="off: "+(e?.message||e),run.apply(this,args)}const list=this.passes,io=list.indexOf(out),ig=list.indexOf(grain),ie=edge?list.indexOf(edge):-1,lunge=grain.uniforms.uLungeCount?grain.uniforms.uLungeCount.value:0,nextOn=i=>{for(let k=i+1;k<list.length;k++)if(list[k]&&list[k].enabled)return k;return-1},cv=this.renderer&&this.renderer.domElement,same=!cv||this.renderTarget1.width===cv.width&&this.renderTarget1.height===cv.height;let ok=same&&out.enabled&&grain.enabled&&!lunge&&io>=0&&nextOn(io)===ig,withEdge=!1;if(ok&&post.mode===3&&edge&&edge.enabled&&nextOn(ig)===ie&&(withEdge=!0),!ok)return post.separate++,post.why=same?!out.enabled||!grain.enabled?"a pass is off":lunge?"lunge":"not adjacent":"scaled targets",run.apply(this,args);active={withEdge},grain.enabled=!1,withEdge&&(edge.enabled=!1);try{return run.apply(this,args)}finally{grain.enabled=!0,withEdge&&(edge.enabled=!0),active=null}};const wrapOut=()=>{if(!out||out.__svWrapped)return;out.__svWrapped=!0;const own=out.render;out.render=function(r,writeBuffer,readBuffer,...rest){if(!active||!mat)return own.call(this,r,writeBuffer,readBuffer,...rest);const fq=this.fsQuad,fr=fq.render;fq.render=()=>{};try{own.call(this,r,writeBuffer,readBuffer,...rest)}finally{fq.render=fr}syncDefines(active.withEdge),mat.uniforms.tDiffuse.value=readBuffer.texture,mat.uniforms.uPx.value.set(readBuffer.width,readBuffer.height),quad.render(r),post.merged++,post.last=active.withEdge?3:2}},prewarm=()=>{try{mat||build();const d={},T=THREE,tm=renderer.toneMapping;T.ColorManagement.getTransfer(renderer.outputColorSpace)===T.SRGBTransfer&&(d.SRGB_TRANSFER="");const TM={[T.LinearToneMapping]:"LINEAR_TONE_MAPPING",[T.ReinhardToneMapping]:"REINHARD_TONE_MAPPING",[T.CineonToneMapping]:"CINEON_TONE_MAPPING",[T.ACESFilmicToneMapping]:"ACES_FILMIC_TONE_MAPPING",[T.AgXToneMapping]:"AGX_TONE_MAPPING",[T.NeutralToneMapping]:"NEUTRAL_TONE_MAPPING"};TM[tm]&&(d[TM[tm]]="");const full={...grain.material.defines||{},...d,SV_EDGE:post.mode===3&&edge?1:0};defKey=JSON.stringify(full),mat.defines=full,mat.needsUpdate=!0;const sc=new T.Scene,m=new T.Mesh(new T.PlaneGeometry(2,2),mat);m.frustumCulled=!1,sc.add(m);const was=renderer.getRenderTarget();renderer.setRenderTarget(null);try{const p=renderer.compileAsync?renderer.compileAsync(sc,new T.OrthographicCamera(-1,1,1,-1,0,1)):renderer.compile(sc,new T.OrthographicCamera(-1,1,1,-1,0,1));post.prewarm="asked",Promise.resolve(p).then(()=>{m.geometry.dispose();const pr=renderer.properties.get(mat)?.currentProgram,gl=renderer.getContext();if(!pr||!gl.getProgramParameter(pr.program,gl.LINK_STATUS)){post.on=!1,post.prewarm="failed",post.stage="off: the merged program did not link"+(pr?": "+String(gl.getProgramInfoLog(pr.program)||"").slice(0,160):"");return}post.prewarm="ready"},e=>{post.on=!1,post.prewarm="failed: "+(e?.message||e)})}finally{renderer.setRenderTarget(was)}}catch(e){post.prewarm="failed: "+(e?.message||e)}},tryWrap=()=>{find()?(wrapOut(),prewarm(),post.stage=post.stage==="waiting"?"ready":post.stage):setTimeout(tryWrap,200)};tryWrap()}})();