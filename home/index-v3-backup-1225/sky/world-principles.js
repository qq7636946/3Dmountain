import*as THREE from"three";const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=(a,b,v)=>{const t=clamp((v-a)/Math.max(.001,b-a));return t*t*(3-2*t)},VERTEX="varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}",FRAGMENT=`
// 2026-12-25 客戶：「一區帶一個背景圖，往下滾更換背景圖」。每一區一張普通照片（網址寫在 HTML 的 data-bg），換圖時用前段同一種水邊
uniform sampler2D uOld,uNew;            // uOld: the globe, or the picture of the section above; uNew: the picture of the section that stands or comes
uniform vec4 uOldT,uNewT;               // where the screen lies in the picture: xy size, zw corner
uniform vec2 uRes,uLod;
uniform vec4 uPool;
uniform vec4 uCard,uBar;
uniform vec2 uDim;                      // how much of the section's words is on the screen: old picture, new picture
uniform vec4 uEdge;                     // x where the water line stands, y its slope, z strength, w its waviness
uniform float uTime,uOldPic,uReadyOld,uReady,uCardR,uFade,uGo;
varying vec2 vUv;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
float card(vec2 s,vec4 c,float r){vec2 p=s*uRes,m=(c.xy+c.zw)*.5,h=(c.zw-c.xy)*.5,q=abs(p-m)-h+r;return smoothstep(.75,-.75,length(max(q,0.))+min(max(q.x,q.y),0.)-r);}
// any photograph, bright or dark, gets the same evening light. While words stand on it the whole picture goes down evenly (no box behind the words), between the sections it opens up
float knee(float l,float a,float b){return l<a?l:a+b*(1.-exp((a-l)/b));}
vec3 grade(vec3 c,vec2 s,float wd,float glass){
 vec2 d=(s-uPool.xy)*uPool.zw;float L=dot(c,vec3(.25,.60,.15));
 c=mix(c,L*vec3(.62,.99,1.28),.32)*mix(.88,1.04,exp(-dot(d,d)));
 vec2 v=(s-.5)*vec2(.92,.98);c=mix(c,vec3(.016,.046,.084),smoothstep(.36,.90,length(v))*.34);
 L=max(dot(c,vec3(.25,.60,.15)),.001);
 return c*mix(vec3(knee(L*.90,.30,.20)),vec3(.92,1.,1.07)*knee(L*.75,.22,.145),max(wd,glass*.6))/L;
}
vec3 deep(vec2 s){return mix(vec3(.027,.075,.122),vec3(.055,.125,.190),smoothstep(-.1,1.1,s.y));}
/* the front's own water edge (front/water-edge.js): the same glints, on a rising line instead of a ring */
float spark(vec2 q,float t,vec2 sc,float s){q=mat2(.819,.574,-.574,.819)*q;vec2 g=q*sc;g.x+=g.y*.3;vec2 i=floor(g);float h=hash(i+s);
 vec2 d=(fract(g)-.5-(vec2(hash(i+s+3.1),hash(i+s+7.7))-.5)*.5)/vec2(.17,.19+.14*h);return exp(-dot(d,d))*pow(max(0.,sin(t*(1.7+2.6*h)+h*41.)),3.)*step(.42,h);}
void main(){
 vec2 uv=vUv,bend=vec2(0.);float side=1.,L=0.,front=1.,band=0.,cr=.5,s=uEdge.z;
 if(uGo>.5){
  vec2 p=(uv-.5)*vec2(uRes.x/uRes.y,1.);float t=uTime,grit=.5;
  front=uEdge.x-mix(uv.y,uv.x,uEdge.y)+(noise(p*vec2(1.7,2.3)+vec2(0.,t*.05))-.5)*uEdge.w;
  float d=front/.017;band=exp(-abs(d)/2.0)*s;
  if(abs(d)<11.){
   cr=noise(p*vec2(22.,14.)+vec2(t*.2,-t*.3))*.6+noise(p*vec2(55.,34.)-vec2(t*.45,t*.15))*.4;
   grit=noise(p*38.+vec2(0.,t*.5))*.65+noise(p*120.-vec2(t*.4,0.))*.35;
   float near=smoothstep(11.,6.,abs(d));cr=mix(.5,cr,near);grit=mix(.5,grit,near);   // no seam where the fine water ends
   bend=(vec2(cr,grit)-.5)*.020*band;
  }
  side=uFade>=0.?uFade:smoothstep(0.,1.,d+(grit-.5)*1.1+(cr-.5)*.5);
  if(abs(d)<11.){float edge=side*(1.-side)*4.,crest=smoothstep(.44,.72,cr),zone=band*(.25+.75*side)+edge*.9*s;
   L=(spark(p,t,vec2(150.,50.),0.)+.75*spark(p,t*1.27,vec2(235.,78.),17.))*crest*zone*2.+smoothstep(.42,.82,cr)*band*.13+edge*smoothstep(.48,.80,cr)*.62*s;}
 }
 float glass=0.;if(uCard.w>0.)glass=max(card(uv,uCard,uCardR),card(uv,uBar,uCardR));
 float soft=glass*3.6;
 vec3 c=deep(uv);
 if(side>.001&&uReady>.001)c=mix(c,grade(texture2DLodEXT(uNew,uv*uNewT.xy+uNewT.zw+bend,max(uLod.y+soft,0.)).rgb,uv,uDim.y,glass),uReady);
 if(uGo>.5){
  /* fresh water behind the edge, it clears and the picture comes through; a wet shade on what stands in front of it */
  float wet=exp(-max(front,0.)/.150)*s;
  c=mix(c,mix(vec3(.022,.080,.145),vec3(.120,.320,.470),cr*cr*1.25)+vec3(.05,.17,.27)*exp(-max(front,0.)/.035)*s,wet*.90);
  if(side<.999){
   vec3 o=uOldPic<.5?texture2DLodEXT(uOld,uv,0.).rgb:mix(deep(uv),grade(texture2DLodEXT(uOld,uv*uOldT.xy+uOldT.zw,max(uLod.x+soft,0.)).rgb,uv,uDim.x,glass),uReadyOld);
   c=mix(o*(1.-.45*exp(-max(-front,0.)*30.)*s),c,side);
  }
  c+=vec3(.80,.90,1.)*L+vec3(.03,.13,.23)*band*(1.-side)*.5;
 }
 c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;
 gl_FragColor=vec4(c,1.);
}`,O7H=(()=>{try{return document.documentElement.hasAttribute("data-opt1207")&&new URLSearchParams(location.search).get("o7H")!=="0"}catch{return!1}})(),O11Q=(()=>{try{return new URLSearchParams(location.search)}catch{return new URLSearchParams}})(),O11C1=document.documentElement.hasAttribute("data-opt1211c")&&O11Q.get("opt1211c")!=="0"&&O11Q.get("o11c1")!=="0",O11C2=document.documentElement.hasAttribute("data-opt1211c")&&O11Q.get("opt1211c")!=="0"&&O11Q.get("o11c2")!=="0";export function createWorldPrinciples({root,reducedMotion=!1,go=()=>{},remeasure=()=>{}}){const section=root.querySelector('[data-world-part="principles"]');if(!section)return null;const body=section.querySelector(".fiwp-layout"),resp=root.querySelector('[data-world-part="responsibility"]'),status=section.querySelector(".fiwp-progress"),chapters=[...section.querySelectorAll("[data-principles-chapter]")];let W=innerWidth,H=innerHeight,top=0,height=0,overflow=0,secondTop=0,contentEnd=0,last=null,disposed=!1,ready=!1,failed=!1,scene=null,camera=null,material=null,quad=null,texture=null,old=null,secondReady=!1,secondFailed=!1,secondReadyAt=0,lastHProp="",lastTravel="",lastMarginBottom="",endY=0,slots=[],asked=!1,begunAt=0,boxes=[],boxKey="",words=[],wordKey="",drawn=null,marginKey="",cachedMarginBottom="",warmJob=null,warming=!1;let moved=0;const onPointer=()=>{moved=performance.now()};addEventListener("pointermove",onPointer,{passive:!0});const pill=resp?.querySelector('[data-world-go="logo"]'),label=pill?.querySelector("span"),was=pill&&{go:pill.dataset.worldGo,text:label?.textContent};pill&&(pill.dataset.worldGo="principles",label&&(label.textContent="OUR PRINCIPLES"));function layout(w,h){if(W=w,H=h,O11C2&&root.classList.contains("is-sea-leg"))return;const hProp=H+"px";(!O11C2||hProp!==lastHProp)&&(lastHProp=hProp,root.style.setProperty("--fiwp-h",hProp)),(!O11C2||section.style.height)&&section.style.removeProperty("height"),(!O11C2||lastTravel!=="0px")&&(lastTravel="0px",body.style.setProperty("--travel","0px"));const nextMarginKey=W+"x"+H+":"+(document.fonts?.status||"");if(O11C2&&marginKey===nextMarginKey&&cachedMarginBottom){lastMarginBottom!==cachedMarginBottom&&(lastMarginBottom=cachedMarginBottom,section.style.marginBottom=cachedMarginBottom);return}height=section.offsetHeight,overflow=Math.max(0,height-H);const end=section.querySelector(".fiwp-bottom")||chapters[chapters.length-1]||body,bottom=end.getBoundingClientRect().bottom-section.getBoundingClientRect().top-(parseFloat(end.style.getPropertyValue("--motion-y"))||0),mb=(-Math.max(0,height-bottom)).toFixed(1)+"px";(!O11C2||mb!==lastMarginBottom)&&(lastMarginBottom=mb,section.style.marginBottom=mb),O11C2&&height>0&&(marginKey=nextMarginKey,cachedMarginBottom=mb)}function snapshot(){return{top,height,overflow,secondTop,contentEnd,endY,marginKey,cachedMarginBottom}}function restore(s,w,h){if(!s)return;Number.isFinite(w)&&(W=w),Number.isFinite(h)&&(H=h),top=s.top,height=s.height,overflow=s.overflow,secondTop=s.secondTop,contentEnd=s.contentEnd,endY=s.endY||s.contentEnd,marginKey=s.marginKey||"",cachedMarginBottom=s.cachedMarginBottom||"";const hProp=H+"px";hProp!==lastHProp&&(lastHProp=hProp,root.style.setProperty("--fiwp-h",hProp)),lastTravel!=="0px"&&(lastTravel="0px",body.style.setProperty("--travel","0px")),cachedMarginBottom&&lastMarginBottom!==cachedMarginBottom&&(lastMarginBottom=cachedMarginBottom,section.style.marginBottom=cachedMarginBottom)}function measure(at,getTop){top=getTop(section),height=section.offsetHeight,overflow=Math.max(0,height-H),secondTop=chapters[1]?getTop(chapters[1]):top+height*.5;const end=section.querySelector(".fiwp-bottom")||chapters[chapters.length-1]||body;contentEnd=getTop(end)+end.offsetHeight-(parseFloat(end.style.getPropertyValue("--motion-y"))||0),at.principles=top,at.principlesH=height,endY=(at.footer||contentEnd)+(at.footerH||H*.65)-H}function sample(y){const enter=clamp((y-(top-H*1.05))/(H*.85)),read=clamp((y-top)/Math.max(1,height-H)),exit=smooth(contentEnd-H*.6,contentEnd-H*.4,y),sceneMix=smooth(secondTop-H*.9,secondTop-H*.1,y);return last={y,enter,read,exit,sceneMix,show:smooth(.25,.9,enter)*(1-exit),active:y>top-H*1.1&&y<top+height+H*1.8},last}{const st=document.createElement("style");st.id="sky-v3-foot";st.textContent="#fiWorld .hf{--f-fill:linear-gradient(180deg,rgb(150 182 210/.13),rgb(120 156 188/.18))!important;--f-line:rgb(255 255 255/.30)!important}#fiWorld .hf-card{box-shadow:inset 0 0 0 1px rgb(255 255 255/.30)!important}";document.head.append(st)}function begin(renderer){scene=new THREE.Scene,camera=new THREE.OrthographicCamera(-1,1,1,-1,0,1),texture=new THREE.DataTexture(new Uint8Array([23,43,65,255]),1,1),texture.needsUpdate=!0,material=new THREE.ShaderMaterial({vertexShader:VERTEX,fragmentShader:FRAGMENT,depthTest:!1,depthWrite:!1,toneMapped:!1,blending:THREE.NoBlending,uniforms:{uOld:{value:texture},uNew:{value:texture},uOldT:{value:new THREE.Vector4()},uNewT:{value:new THREE.Vector4()},uRes:{value:new THREE.Vector2(W,H)},uLod:{value:new THREE.Vector2()},uPool:{value:new THREE.Vector4(.7,.7,1.6,1.9)},uDim:{value:new THREE.Vector2()},uCard:{value:new THREE.Vector4()},uBar:{value:new THREE.Vector4()},uCardR:{value:20},uEdge:{value:new THREE.Vector4()},uTime:{value:0},uOldPic:{value:0},uReadyOld:{value:0},uReady:{value:0},uFade:{value:-1},uGo:{value:1}}}),quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),material),quad.frustumCulled=!1,scene.add(quad),ready=secondReady=!0,O11C1&&renderer&&!warmJob&&!warming&&warm(renderer)}function warm(renderer){if(!O11C1||disposed||!renderer)return Promise.resolve();if(warmJob)return warmJob;if(!scene){warming=!0;try{begin(renderer)}finally{warming=!1}}return!scene||!camera?Promise.resolve():(warmJob=(async()=>{try{texture&&renderer.initTexture?.(texture);const prevTarget=renderer.getRenderTarget();let p;try{renderer.setRenderTarget(null),p=renderer.compileAsync?renderer.compileAsync(scene,camera):Promise.resolve(renderer.compile(scene,camera))}finally{renderer.setRenderTarget(prevTarget)}if(await p,disposed||!scene||!camera)return;const rt=new THREE.WebGLRenderTarget(2,2,{depthBuffer:!1}),prevRT=renderer.getRenderTarget();try{material.uniforms.uRes.value.set(2,2),material.uniforms.uOld.value=texture,renderer.setRenderTarget(rt),renderer.render(scene,camera)}finally{renderer.setRenderTarget(prevRT),rt.dispose()}}catch{}})(),warmJob)}const size=new THREE.Vector2;
/* 2026-12-25 一區一張背景圖。每一區（.fiwp-chapter）的 HTML 寫 data-bg="圖的網址"，手機另外的圖寫 data-bg-phone；沒寫就沿用上一區的圖。
   套程式時只換這兩個屬性，區塊多幾個、少幾個都可以。圖放同一個網域（或允許跨網域讀取）。 */
const EACH=new URLSearchParams(location.search).get("skyRest")==="0",PHONE=innerWidth<=760&&innerWidth<innerHeight*.75,DRIFT=.08;
const addr=e=>{const v=(PHONE&&e.dataset.bgPhone)||e.dataset.bg||"";return v?new URL(v,location.href).href:""};
chapters.forEach((e,i)=>{const url=addr(e),same=slots.find(x=>x.url===url);slots.push(url?same||{url,tex:null,at:0,w:16,h:9}:slots[i-1]||{url:"",tex:null,at:0,w:16,h:9})});
/* one after the other, one upload per frame; a very large photograph is made as small as the screen needs before it goes to the graphics card */
function load(renderer){if(asked||disposed||!material)return;asked=!0;
 const opt={imageOrientation:"flipY",premultiplyAlpha:"none",colorSpaceConversion:"none"},beat=()=>new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0)));
 (async()=>{for(const x of new Set(slots)){if(!x.url)continue;try{
   const r=await fetch(x.url,{priority:"low"});if(!r.ok)throw new Error(r.status);const file=await r.blob();let b=await createImageBitmap(file,opt);
   const need=Math.max(size.x/b.width,size.y*(1+DRIFT)/b.height);if(need<.72){const w=Math.round(b.width*need);b.close();b=await createImageBitmap(file,{...opt,resizeWidth:w,resizeQuality:"high"})}
   if(disposed){b.close();return}await beat();
   const t=new THREE.Texture(b);t.flipY=!1;t.colorSpace=THREE.NoColorSpace;t.generateMipmaps=!0;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.needsUpdate=!0;renderer.initTexture(t);x.w=b.width;x.h=b.height;b.close();x.tex=t;x.at=performance.now()
  }catch(e){console.warn("Background picture did not come:",x.url,e?.message||e)}await beat()}})()}
/* like background-size: cover, and a little drift while its section passes (k 0 → 1) */
function cover(v,x,k){const z=Math.max(size.x/x.w,size.y*(1+DRIFT)/x.h),w=size.x/(x.w*z),h=size.y/(x.h*z),d=Math.min(1-h,h*DRIFT);v.set(w,h,(1-w)/2,(1-h)/2+d*(.5-k));return Math.max(-.25,-Math.log2(z)-.25)}
/* where the words of every section begin and end, read once per size */
function readWords(){const wk=W+"|"+H+"|"+Math.round(top)+"|"+Math.round(height);if(wk===wordKey)return;const f=section.getBoundingClientRect(),rel=r=>[r.left,r.top-f.top,r.right,r.bottom-f.top];if(f.width<=2)return;
 words=chapters.map(e=>{const c=e.querySelector(".fiwp-cards")?.getBoundingClientRect(),q=[...e.querySelectorAll(".fiwp-eyebrow,.fiwp-title,.fiwp-title-zh,.fiwp-lead,.fiwp-lead-en,.fiwp-chapter-end")].map(e=>{const n=document.createRange();n.selectNodeContents(e);return n.getBoundingClientRect()}).filter(r=>r.width>1);
  const l=q.length?{left:Math.min(...q.map(r=>r.left)),top:Math.min(...q.map(r=>r.top)),right:Math.max(...q.map(r=>r.right)),bottom:Math.max(...q.map(r=>r.bottom))}:null,box=e.getBoundingClientRect();return{box:rel(box),first:Math.min(l?l.top:1e9,c?c.top:1e9)-f.top,end:Math.max(l?l.bottom:-1e9,c?c.bottom:-1e9)-f.top}});
 /* the water line between two sections runs through the free space between their words */
 words.forEach((w,i)=>{if(!i){w.from=w.to=top;return}const gap=top+(words[i-1].end+w.first)/2,stop=top+w.box[1];w.from=gap-H;w.to=Math.max(w.from+H*.5,Math.min(gap,stop-H*.015))});wordKey=wk}
/* which picture stands, which one comes, and how far the line has risen */
function frame(p,u,now){readWords();const y=p.y,n=words.length||1;let i=0;while(i<n-1&&y>words[i+1].from)i++;
 const w=words[i],ready=x=>x?.tex?smooth(0,700,now-x.at):0,span=j=>{const a=j?words[j].from:top-H*1.05,b=words[j+1]?words[j+1].to:Math.max(endY,a+1);return clamp((y-a)/Math.max(1,b-a))};
 const x=slots[i],entering=p.enter<1,q=i&&w?clamp((y-w.from)/Math.max(1,w.to-w.from)):1,wipe=!entering&&q<1&&slots[i-1]!==x,asp=clamp(W/H/1.6,.25,1);
 u.uNew.value=x?.tex||texture;u.uReady.value=ready(x);let l1=x?.tex?cover(u.uNewT.value,x,words.length?span(i):0):0,l0=0;
 u.uGo.value=entering||wipe?1:0;u.uFade.value=-1;
 if(entering){const e=reducedMotion?smooth(0,1,p.enter):p.enter,k=smooth(0,1,e),m=reducedMotion?0:1;u.uOldPic.value=0;u.uEdge.value.set(k*1.5-.25,.24*asp,smooth(0,.10,k)*(1-smooth(.90,1,k))*m,.17*smooth(0,.12,k)*(1-smooth(.88,1,k)));if(reducedMotion||e<=.0001)u.uFade.value=e<=.0001?0:k}
 else if(wipe){const o=slots[i-1],m=.15;u.uOldPic.value=1;u.uOld.value=o?.tex||texture;u.uReadyOld.value=ready(o);if(o?.tex)l0=cover(u.uOldT.value,o,span(i-1));u.uEdge.value.set(q*(1+2*m)-m,.13*asp,smooth(0,.10,q)*(1-smooth(.90,1,q))*(reducedMotion?0:1),.12*smooth(0,.12,q)*(1-smooth(.88,1,q)));if(reducedMotion)u.uFade.value=smooth(.3,.7,q)}
 u.uLod.value.set(l0,l1);
 /* one soft pool of light, upper right */
 u.uPool.value.set(PHONE?.55:.70,.72,PHONE?.9:1.5,1.7);
 const z=size.x/W,dim=w=>w?(1-smooth(H*.60,H*.98,top+w.first-y))*smooth(H*.04,H*.36,top+w.end-y):0;u.uDim.value.set(dim(words[i-1]),dim(w));
 /* the footer's two glass boxes: their places inside the footer are read once per size, the rest is scroll */
 const on=contentEnd-y<H*1.02;if(on){const key=W+"|"+H+"|"+Math.round(contentEnd);if(key!==boxKey){const f=document.querySelector("#fiWorld .fiw-footer")?.getBoundingClientRect(),q=n=>{const r=document.querySelector(n)?.getBoundingClientRect();return f&&r&&r.width>2?[r.left,r.top-f.top,r.right,r.bottom-f.top]:null};boxes=[q("#fiWorld .hf-main"),q("#fiWorld .hf-bar")];boxes[0]&&(boxKey=key)}}
 const y0=contentEnd-y,put=(v,r)=>on&&r?v.set(r[0]*z,(H-y0-r[3])*z,r[2]*z,(H-y0-r[1])*z):v.set(0,0,0,0);put(u.uCard.value,boxes[0]);put(u.uBar.value,boxes[1]);u.uCardR.value=20*z;return entering||wipe}
function render(s,time,ctx){const p=s.principles;if(!p||disposed)return!1;if(!scene&&p.y>top-H*2.5){begin(ctx.renderer);begunAt=performance.now()}if(!scene)return!1;
 const r=ctx.renderer;r.getDrawingBufferSize(size);
 /* the pictures come while the visitor looks at the globe, after its clouds have opened; at the latest when the water starts to rise */
 if(!asked&&(p.enter>0||performance.now()-begunAt>2600))load(r);if(p.enter<=0)return!1;const u=material.uniforms;
 /* a picture that stands costs nothing: the canvas keeps it, it is drawn again only when something moves */
 const now=performance.now(),still=drawn&&!drawn.go&&p.enter>=1&&drawn.y===p.y&&drawn.w===size.x&&drawn.h===size.y&&drawn.cw===r.domElement.width&&drawn.ch===r.domElement.height&&drawn.show===p.show&&slots.every(x=>!x.tex||now-x.at>900)&&now-moved>1500;if(still&&!EACH)return!0;
 u.uRes.value.copy(size);u.uTime.value=reducedMotion?0:time%600;const go=frame(p,u,now);
 drawn={go:go&&!reducedMotion,y:p.y,w:size.x,h:size.y,cw:r.domElement.width,ch:r.domElement.height,show:p.show};
 if(p.enter<1){(!old||old.image.width!==size.x||old.image.height!==size.y)&&(old?.dispose(),old=new THREE.FramebufferTexture(size.x,size.y),old.minFilter=old.magFilter=THREE.LinearFilter),ctx.draw(),r.copyFramebufferToTexture(old),u.uOld.value=old}
 r.setRenderTarget(null),r.render(scene,camera);return!0}function paint(s){const p=s.principles;if(!p)return;const showText=p.show.toFixed(3);body.style.getPropertyValue("--show")!==showText&&body.style.setProperty("--show",showText),body.style.getPropertyValue("--travel")!=="0px"&&body.style.setProperty("--travel","0px");const visibleText=p.show>.001?"visible":"hidden";body.style.visibility!==visibleText&&(body.style.visibility=visibleText),body.inert!==p.show<.01&&(body.inert=p.show<.01);{const readText=p.read.toFixed(3),pe=O7H&&status?status:section;pe.style.getPropertyValue("--progress")!==readText&&pe.style.setProperty("--progress",readText)}if(root.classList.contains("is-principles")!==p.show>.01&&root.classList.toggle("is-principles",p.show>.01),resp&&p.enter>.05&&p.y<top+height&&!resp.inert&&(resp.inert=!0),status){const opacityText=p.show.toFixed(3);opacityText!==statusOpacityText&&(statusOpacityText=opacityText,status.style.opacity=opacityText)}}let statusOpacityText="";const stopY=()=>top,stops=()=>[stopY(),secondTop];function close(){root.classList.remove("is-principles"),body.style.visibility="hidden"}function dispose(){disposed=!0,close(),removeEventListener("pointermove",onPointer),slots.forEach(x=>x.tex?.dispose()),texture?.dispose(),old?.dispose(),material?.dispose(),quad?.geometry.dispose(),pill&&was&&(pill.dataset.worldGo=was.go,label&&(label.textContent=was.text))}return{layout,measure,sample,render,paint,stopY,stops,close,dispose,warm,snapshot,restore,get state(){return{top,height,overflow,secondTop,contentEnd,ready,failed,secondReady,secondFailed,flow:"document",pictures:slots.map(x=>({url:x.url,ready:!!x.tex})),sample:last}}}}