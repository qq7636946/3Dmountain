export const GLACIER_GLSL=`
  uniform float uGlOn,uGlDepth,uGlThick,uGlBand,uGlBandY,uGlRim,uGlInk,uGlFill,uGlBounce,uGlEdge,uGlGlint,uGlGlintPow,uGlLens,uGlInner,uGlCaustic;
  uniform vec3 uGlCore,uGlBandHigh,uGlBandLow,uGlRimCol,uGlInkCol,uGlFillCol,uGlBounceCol,uGlSun;
  /* What the surface being shaded knows about the glyph: how far in from its outline (wordmark heights, <0 unknown),
     how much it is a face rather than a wall (<0 unknown), which way the outline faces there (world), and how much
     of it is the brand's blue stroke. Set in main() by the letter's glass and the blue stroke; the defaults fall
     back to the view angle. */
  float glInner=-1.,glFace=-1.,glBrand=0.;
  vec3 glOutW=vec3(0.);
  /* The water's body: clear, a faint cyan where it is thick. */
  vec3 glacierBody(vec3 through,float NdV,float inner,float face,vec3 obj){
    if(uGlOn<.5)return through;
    float f=face<0.?smoothstep(.55,.95,NdV):face;
    float core=inner<0.?.4:clamp(inner/.06,0.,1.);
    float T=uGlThick*mix(1.,.15+.85*core,f)/max(NdV,.4);
    vec3 tr=exp(-uGlDepth*(1.-.8*glBrand)*T*vec3(.5,.2,.07));
    return mix(through*tr,uGlCore,clamp(uGlDepth*.16*core*f*(1.-glBrand),0.,.22));
  }
  /* The light on the water. */
  vec3 glacierSurface(vec3 color,vec3 N,vec3 V,float NdV,vec3 R,vec3 obj,float inner,float face,vec3 outW){
    if(uGlOn<.5)return color;
    vec3 S=normalize(uGlSun);
    float edge=1.-NdV;
    float f=face<0.?smoothstep(.55,.95,NdV):face;
    /* which way this bit faces across the picture (the outline's own direction on a letter), against the sun \u2014
       which stands mostly behind the mark, a little up and to the left: left and top edges catch it */
    vec2 nxy=dot(outW.xy,outW.xy)>1e-6?normalize(outW.xy):(dot(N.xy,N.xy)>1e-6?normalize(N.xy):vec2(0.));
    float sunward=dot(nxy,normalize(S.xy+vec2(1e-4,0.)));
    float sunSide=smoothstep(.25,.85,sunward);
    /* the water's edge: a dark refraction ring just inside the outline, darker away from the sun ... */
    float ring=inner<0.?smoothstep(.3,.75,edge)*(1.-smoothstep(.82,.97,edge))
      :smoothstep(.003,.014,inner)*(1.-smoothstep(.02,.055,inner))*f;
    color=mix(color,color*.42+uGlInkCol*.3,clamp(uGlInk*ring*mix(1.,.55,sunSide),0.,1.));
    /* ... and the bright meniscus line on the outline itself, warm on the sun side */
    float meniscus=inner<0.?pow(edge,7.):(1.-smoothstep(0.,.007,inner))*f;
    color+=mix(vec3(.9,.95,1.),uGlRimCol,sunSide)*meniscus*uGlEdge;
    /* the sky in it: cobalt above, the bright horizon line, the haze below \u2014 strongest where the water turns away */
    float by=obj.y*.42+R.y*.8-uGlBandY;
    vec3 band=mix(uGlBandLow,uGlBandHigh,smoothstep(-.3,.45,by));
    float bandAmt=uGlBand*(.12+.88*pow(edge,1.4))*(1.-.5*glBrand);
    color=color*(1.-.25*bandAmt)+(band*.35+uGlBandLow*exp(-by*by/.006)*.75)*bandAmt;
    /* the low sun coming through the sun-side edge */
    color+=uGlRimCol*(inner<0.?pow(edge,2.2):(1.-smoothstep(0.,.035,inner))*f)*sunSide*uGlRim;
    /* a little sky from above, the lake from below */
    color+=uGlFillCol*uGlFill*smoothstep(-.1,.8,N.y)*edge;
    color+=uGlBounceCol*uGlBounce*smoothstep(.05,-.8,N.y);
    /* light inside the water: the room's windows seen off its back surface \u2014 what makes a drop sparkle \u2014 strongest
       where the water faces the lens */
    vec3 rIn=refract(V,N,.75);
    color+=textureCubeLodEXT(uEnv,vec3(rIn.x,rIn.y,-rIn.z),1.2).rgb*uGlInner*.35*f*(1.-.6*glBrand)*NdV;
    /* the low sun gathered by the rounded water onto its far side: a soft warm caustic just inside the far edge */
    float far=inner<0.?smoothstep(.2,.6,edge)*(1.-smoothstep(.7,.95,edge)):smoothstep(.012,.03,inner)*(1.-smoothstep(.045,.08,inner))*f;
    color+=mix(uGlRimCol,vec3(1.),.45)*far*smoothstep(.15,-.6,sunward)*uGlCaustic;
    /* the wet glint: small, hot, warm, high on the sun side */
    vec3 K=normalize(vec3(S.x*1.4,max(S.y,.1)*1.4+.4,.8));
    color+=mix(vec3(1.),uGlRimCol,.45)*pow(max(dot(R,K),0.),uGlGlintPow)*uGlGlint;
    return color;
  }
`,REFERENCE_LOGO_GLASS={glOn:0,glCore:"#2c6aa6",glDepth:.55,glThick:1,glLens:1,glBandHigh:"#3b74b9",glBandLow:"#dbe6f0",glBand:.45,glBandY:.05,glRimColor:"#ffc690",glRim:.7,glInkColor:"#13233c",glInk:.55,glFillColor:"#3b74b9",glFill:.08,glBounceColor:"#4d7f8c",glBounce:.05,glEdge:.7,glGlint:1.3,glGlintPow:26,glInner:.5,glCaustic:.3,iorA:1.52,iorDelta:.16,iridescence:.12,sceneDepth:3.05,normalScale:.32,uvScale:.9500000000000001,sceneMix:.68,reflectionStrength:1.55,fresnelPower:2.7,reflectFloor:.2,envRoughness:.06,tint:"#dfe8f2",mirrorSea:.62,envSky:.88,envStudio:.26,sunSpec:.7,sunPow:320,sunDisc:1.1,samples:8,frostBlur:.006,iridPatch:.1,tiles:0,swell:1.2000000000000002,grain:.14,reliefScale:1,bubble:.14,bubbleScale:26,bubbleSize:.26,cloud:.11,frost:.16,frostFine:.14,frostScale:78,rim:.15,rimPow:5.5,rough:.065,shade:.78,shadeColor:"#26303f",sss:.09,sssColor:"#e2ecf8",graze:.12,specCap:.95};const NOISE_GLSL=`
  float hash21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
  vec3 hash33(vec3 p){
    p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6)));
    return fract(sin(p) * 43758.5453123);
  }
  float noise2(vec2 p){
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3. - 2. * f);
    return mix(mix(hash21(i), hash21(i + vec2(1., 0.)), f.x), mix(hash21(i + vec2(0., 1.)), hash21(i + vec2(1., 1.)), f.x), f.y);
  }
  float fbm2(vec2 p){
    float v = 0., a = .5;
    for (int i = 0; i < 5; i++) { v += a * noise2(p); p = p * 2.03 + vec2(17.1, 9.7); a *= .5; }
    return v;
  }
  float hash31(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453123); }
  float noise3(vec3 p){
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3. - 2. * f);
    return mix(
      mix(mix(hash31(i), hash31(i + vec3(1., 0., 0.)), f.x), mix(hash31(i + vec3(0., 1., 0.)), hash31(i + vec3(1., 1., 0.)), f.x), f.y),
      mix(mix(hash31(i + vec3(0., 0., 1.)), hash31(i + vec3(1., 0., 1.)), f.x), mix(hash31(i + vec3(0., 1., 1.)), hash31(i + vec3(1., 1., 1.)), f.x), f.y),
      f.z);
  }
  vec2 voronoi3(vec3 p){
    vec3 i = floor(p), f = fract(p);
    float f1 = 8., f2 = 8.;
    for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
      vec3 g = vec3(float(x), float(y), float(z));
      vec3 o = hash33(i + g);
      vec3 r = g + o - f;
      float d = dot(r, r);
      if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) { f2 = d; }
    }
    return vec2(sqrt(f1), sqrt(f2));
  }
  /* The seed point of the nearest voronoi cell, for per-cell values. */
  vec3 voronoiCell(vec3 p){
    vec3 i = floor(p), f = fract(p);
    float f1 = 8.; vec3 id = vec3(0.);
    for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
      vec3 g = vec3(float(x), float(y), float(z));
      vec3 o = hash33(i + g);
      vec3 r = g + o - f;
      float d = dot(r, r);
      if (d < f1) { f1 = d; id = i + g + o; }
    }
    return id;
  }
`;export function createReferenceLogoGlass(THREE,{renderer,config,mobile=!1}){const RK=config;function jsHash(x,y,z){const s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453123;return s-Math.floor(s)}function jsNoise(x,y,z){const ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z);let fx=x-ix,fy=y-iy,fz=z-iz;fx=fx*fx*(3-2*fx),fy=fy*fy*(3-2*fy),fz=fz*fz*(3-2*fz);const l=(a,b,t)=>a+(b-a)*t;return l(l(l(jsHash(ix,iy,iz),jsHash(ix+1,iy,iz),fx),l(jsHash(ix,iy+1,iz),jsHash(ix+1,iy+1,iz),fx),fy),l(l(jsHash(ix,iy,iz+1),jsHash(ix+1,iy,iz+1),fx),l(jsHash(ix,iy+1,iz+1),jsHash(ix+1,iy+1,iz+1),fx),fy),fz)}function jsFbm(x,y,z,oct=4){let v=0,a=.5,f=1;for(let i=0;i<oct;i++)v+=a*jsNoise(x*f+3.1,y*f+7.7,z*f+1.3),f*=2.02,a*=.5;return v}function wavelengthRGB(l){let r=0,g=0,b=0;l<440?(r=-(l-440)/60,b=1):l<490?(g=(l-440)/50,b=1):l<510?(g=1,b=-(l-510)/20):l<580?(r=(l-510)/70,g=1):l<645?(r=1,g=-(l-645)/65):r=1;let f=1;return l<420?f=.3+.7*(l-380)/40:l>680&&(f=.3+.7*(700-l)/20),[r*f,g*f,b*f]}function spectrumTexture(){const data=new Uint8Array(8192);for(let i=0;i<1024;i++){const x=i/1023,c=wavelengthRGB(380+x*320);data[i*4]=c[0]*255,data[i*4+1]=c[1]*255,data[i*4+2]=c[2]*255,data[i*4+3]=255;const o=(1024+i)*4,ph=x*4.2+1.2;data[o]=(.66+.2*Math.cos(ph))*255,data[o+1]=(.76+.18*Math.cos(ph+2.1))*255,data[o+2]=(.86+.14*Math.cos(ph+4.2))*255,data[o+3]=255}const t=new THREE.DataTexture(data,1024,2);return t.minFilter=t.magFilter=THREE.LinearFilter,t.needsUpdate=!0,t}function stoneNormalTexture(size=512){const build=stoneNormalBuild(size,null,null);let step;for(;!(step=build.next()).done;);return step.value}function stoneNormalSliced(size=512){if(typeof document=="object"&&document.documentElement?.hasAttribute?.("data-rise-opt4")&&document.documentElement.dataset.flow2Start==="valley"&&new URLSearchParams(location.search).get("opt4")!=="0"){const t2=new THREE.DataTexture(new Uint8Array([128,128,255,255]),1,1);return t2.wrapS=t2.wrapT=THREE.RepeatWrapping,t2.magFilter=t2.minFilter=THREE.LinearFilter,t2.needsUpdate=!0,t2}const flat=new Uint8Array(size*size*4);for(let o=0;o<flat.length;o+=4)flat[o]=128,flat[o+1]=128,flat[o+2]=255,flat[o+3]=255;const t=new THREE.DataTexture(flat,size,size);t.wrapS=t.wrapT=THREE.RepeatWrapping,t.generateMipmaps=!0,t.minFilter=THREE.LinearMipmapLinearFilter,t.magFilter=THREE.LinearFilter,t.needsUpdate=!0;let from=performance.now();const build=stoneNormalBuild(size,t,()=>performance.now()-from>3);return(async()=>{for(;;){if(build.next().done)return;globalThis.scheduler?.yield?await globalThis.scheduler.yield():await new Promise(r=>setTimeout(r,0)),from=performance.now()}})(),t}function*stoneNormalBuild(size,into,due){const tiles=Math.max(1,Math.round(6*RK.reliefScale)),hash2=(x,y,k2)=>{const v=Math.sin(x*127.1+y*311.7+k2*74.7)*43758.5453;return v-Math.floor(v)},h=new Float32Array(size*size);for(let j=0;j<size;j++){due&&due()&&(yield);for(let i=0;i<size;i++){const px=i/size*tiles,py=j/size*tiles,tileWeight=RK.tiles;let tileHeight=tileWeight;if(tileWeight!==0){const ix=Math.floor(px),iy=Math.floor(py);let f1=9,f2=9;for(let gy=-1;gy<=1;gy++)for(let gx=-1;gx<=1;gx++){const cx=((ix+gx)%tiles+tiles)%tiles,cy=((iy+gy)%tiles+tiles)%tiles,dx=ix+gx+hash2(cx,cy,1)-px,dy=iy+gy+hash2(cx,cy,2)-py,d=Math.sqrt(dx*dx+dy*dy);d<f1?(f2=f1,f1=d):d<f2&&(f2=d)}tileHeight=Math.min(1,(f2-f1)/.09)*(.7+.3*hash2(ix,iy,3))*.8*tileWeight}const grain=jsFbm(px*5.3,py*5.3,1.7,3)-.5,swell=jsFbm(px*.55,py*.55,2.9,3)-.5;h[j*size+i]=tileHeight+grain*RK.grain+(jsNoise(px*1.7,py*1.7,4.2)-.5)*.2+swell*RK.swell}}const data=new Uint8Array(size*size*4),k=2.4*size/64;for(let j=0;j<size;j++)for(let i=0;i<size;i++){const l=h[j*size+(i-1+size)%size],r=h[j*size+(i+1)%size],u=h[(j-1+size)%size*size+i],d=h[(j+1)%size*size+i];let nx=-(r-l)*k,ny=-(d-u)*k,nz=1;const len=Math.hypot(nx,ny,nz);nx/=len,ny/=len,nz/=len;const o=(j*size+i)*4;data[o]=(nx*.5+.5)*255,data[o+1]=(ny*.5+.5)*255,data[o+2]=(nz*.5+.5)*255,data[o+3]=255}if(into)return into.image.data.set(data),into.needsUpdate=!0,into;const t=new THREE.DataTexture(data,size,size);return t.wrapS=t.wrapT=THREE.RepeatWrapping,t.generateMipmaps=!0,t.minFilter=THREE.LinearMipmapLinearFilter,t.magFilter=THREE.LinearFilter,t.needsUpdate=!0,t}function studioScene(){const sc=new THREE.Scene;sc.add(new THREE.Mesh(new THREE.BoxGeometry(24,24,24),new THREE.MeshBasicMaterial({color:460552,side:THREE.BackSide})));const panel=(w,h,x,y,z,lum)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(lum*.96,lum,lum*1.06),side:THREE.DoubleSide}));m.position.set(x,y,z),m.lookAt(0,0,0),sc.add(m)};return panel(7,4.5,-6,6,5,5),panel(1.6,9,9,1,-3,4),panel(3.5,3.5,-9,-1.5,-1,1.2),panel(10,1.2,.5,9.5,-2,2.5),panel(9,.6,0,-1.2,10,.9),panel(14,14,0,-11.5,0,.06),sc}const spectrum=spectrumTexture();let normalMap=document.documentElement.dataset.flow2Start==="valley"&&document.documentElement.hasAttribute("data-rise-studio-pbr")&&["perf","optR"].every(k=>new URLSearchParams(location.search).get(k)!=="0")&&!(new URLSearchParams(location.search).get("optRoff")||"").split(",").includes("glassBake")?stoneNormalSliced():stoneNormalTexture();const cube=new THREE.WebGLCubeRenderTarget(256,{type:THREE.HalfFloatType,generateMipmaps:!0,minFilter:THREE.LinearMipmapLinearFilter}),room=studioScene(),captureCamera=new THREE.CubeCamera(.1,100,cube),previousTone=renderer.toneMapping,previousTarget=renderer.getRenderTarget();try{renderer.toneMapping=THREE.NoToneMapping,captureCamera.update(renderer,room)}finally{renderer.toneMapping=previousTone,renderer.setRenderTarget(previousTarget)}room.traverse(o=>{o.geometry?.dispose(),o.material?.dispose()});const target=new THREE.WebGLRenderTarget(2,2,{type:THREE.HalfFloatType,depthBuffer:!0});target.texture.name="Logo refraction backdrop";const floatKeys={uIorA:"iorA",uIorDelta:"iorDelta",uIrid:"iridescence",uSceneDepth:"sceneDepth",uNormalScale:"normalScale",uUvScale:"uvScale",uSceneMix:"sceneMix",uReflStr:"reflectionStrength",uFresnelPow:"fresnelPower",uReflFloor:"reflectFloor",uEnvRough:"envRoughness",uEnvSky:"envSky",uEnvStudio:"envStudio",uSunSpec:"sunSpec",uSunPow:"sunPow",uSunDisc:"sunDisc",uFrostBlur:"frostBlur",uIridPatch:"iridPatch",uBubble:"bubble",uBubbleScale:"bubbleScale",uBubbleSize:"bubbleSize",uCloud:"cloud",uFrost:"frost",uFrostFine:"frostFine",uFrostScale:"frostScale",uRim:"rim",uRimPow:"rimPow",uRough:"rough",uShade:"shade",uSSS:"sss",uGraze:"graze",uSpecCap:"specCap",uGlOn:"glOn",uGlDepth:"glDepth",uGlThick:"glThick",uGlLens:"glLens",uGlBand:"glBand",uGlBandY:"glBandY",uGlRim:"glRim",uGlInk:"glInk",uGlFill:"glFill",uGlBounce:"glBounce",uGlEdge:"glEdge",uGlGlint:"glGlint",uGlGlintPow:"glGlintPow",uGlInner:"glInner",uGlCaustic:"glCaustic"},uniforms={uFlash:{value:new THREE.Vector4},uFlashColor:{value:new THREE.Color("#6fbcff")},uFlashSoft:{value:new THREE.Vector4(.1,0,1,.07)},uFlashWater:{value:new THREE.Vector2(1,1)},uFlashRim:{value:0},uLiquidTime:{value:0},uLiquidAmount:{value:1},uBackdrop:{value:target.texture},uSpectrum:{value:spectrum},uNormalMap:{value:normalMap},uEnv:{value:cube.texture},uProjView:{value:new THREE.Matrix4},uCam:{value:new THREE.Vector3},uOpacity:{value:1},uTint:{value:new THREE.Color(config.tint)},uShadeColor:{value:new THREE.Color(config.shadeColor)},uSSSColor:{value:new THREE.Color(config.sssColor)},uSkyTop:{value:new THREE.Color},uSkyLow:{value:new THREE.Color},uSeaNear:{value:new THREE.Color},uSeaFar:{value:new THREE.Color},uSunDir:{value:new THREE.Vector3(-.35,.28,-.9).normalize()},uSunCol:{value:new THREE.Color("#ffffff")},uGlCore:{value:new THREE.Color},uGlBandHigh:{value:new THREE.Color},uGlBandLow:{value:new THREE.Color},uGlRimCol:{value:new THREE.Color},uGlInkCol:{value:new THREE.Color},uGlFillCol:{value:new THREE.Color},uGlBounceCol:{value:new THREE.Color},uGlSun:{value:new THREE.Vector3(-.31,.19,-.93).normalize()}};for(const[uniform,key]of Object.entries(floatKeys))uniforms[uniform]={value:config[key]};const floatBindings=Object.entries(floatKeys).map(([uniform,key])=>[uniforms[uniform],key]),colorBindings=[["uTint","tint"],["uShadeColor","shadeColor"],["uSSSColor","sssColor"],["uGlCore","glCore"],["uGlBandHigh","glBandHigh"],["uGlBandLow","glBandLow"],["uGlRimCol","glRimColor"],["uGlInkCol","glInkColor"],["uGlFillCol","glFillColor"],["uGlBounceCol","glBounceColor"]].map(([uniform,key])=>({uniform:uniforms[uniform],key,source:void 0,scale:void 0,ready:!1})),paletteBindings=[["uSkyTop","top"],["uSkyLow","horizon"],["uSeaNear","lower"],["uSeaFar","ink"]].map(([uniform,key],index)=>({uniform:uniforms[uniform],key,scaled:index>1,source:void 0,scale:void 0,ready:!1}));function syncColor(binding,source,scale=1){binding.ready&&binding.source===source&&binding.scale===scale&&(source===null||typeof source!="object")||(binding.uniform.value.set(source),scale!==1&&binding.uniform.value.multiplyScalar(scale),binding.source=source,binding.scale=scale,binding.ready=!0)}const material=new THREE.ShaderMaterial({name:"Logo \xB7 index optical glass",uniforms,transparent:!0,depthWrite:!0,defines:{SAMPLES:mobile?4:Math.round(config.samples)},vertexShader:`
      varying vec3 vWorld,vNormal,vObj;
      varying vec2 vUv;
      uniform float uLiquidTime,uLiquidAmount;
      void main(){
        vObj=position*2.4; vUv=uv;
        float t=uLiquidTime;
        vec3 lp=position;
        lp.x+=sin(position.y*5.2+position.x*2.1+t*.74)*.006*uLiquidAmount;
        lp.y+=sin(position.x*3.5+position.y*2.0-t*.63)*.010*uLiquidAmount;
        lp.z+=sin(position.x*5.0+position.y*3.1+t*.81)*.008*uLiquidAmount;
        vec4 w=modelMatrix*vec4(lp,1.);
        vWorld=w.xyz; vNormal=mat3(modelMatrix)*normal;
        gl_Position=projectionMatrix*viewMatrix*w;
      }
    `,fragmentShader:NOISE_GLSL+`
      uniform float uLiquidTime,uLiquidAmount;

uniform vec4 uFlash; uniform vec3 uFlashColor;   // edge line, noise scale, its clock, gain
uniform vec4 uFlashSoft;   // line width, rounded creases, fine layers, light in the body (.1, 0, 1, .07 is the first, crisp version)
uniform vec2 uFlashWater;   // x 0 the folded lines, 1 flowing water; y how far the swells bend each other
uniform float uFlashRim;    // light on the edges, as the closing LOGO's bevels
/* no folds: long swells drifting one way, each bending the next. The same field as the closing LOGO's (emberFlow in world-logo-ember.js), same range as flashNoise */
float flashFlow(vec3 p, float t) {
  vec2 q = p.xy + p.z * vec2(.35, -.25);
  float s = t * 3.;
  q += .55 * uFlashWater.y * vec2(sin(q.y * 1.25 + s * .9), cos(q.x * 1.1 - s * .7));
  q += .24 * uFlashWater.y * vec2(sin(q.y * 2.7 - s * 1.1 + 1.7), cos(q.x * 2.4 + s * .95 + .6));
  return .285 + .285 * (.68 * sin(q.x * 1.9 + q.y * 1.1 - s) + .32 * sin(q.y * 3.1 - q.x * 1.4 + s * .7 + 2.1));
}
float flashTri(float x) { float t = abs(fract(x) - .5) * 2.; return mix(t, t * t * (3. - 2. * t), uFlashSoft.y) * .5; }
vec3 flashTri3(vec3 p) { return vec3(flashTri(p.z + flashTri(p.y)), flashTri(p.z + flashTri(p.x)), flashTri(p.y + flashTri(p.x))); }
float flashNoise(vec3 p, float t) {
  float z = 1.4, rz = 0.; vec3 bp = p;
  for (int i = 0; i < 4; i++) { vec3 dg = flashTri3(bp * 2.); p += dg + t; bp *= 1.8; z *= 1.5; p *= 1.2; float layer = flashTri(p.z + flashTri(p.x + flashTri(p.y))); rz += (i < 2 ? layer : mix(.25, layer, uFlashSoft.z)) / z; bp += .14; }
  return rz;
}
vec3 flashLight(vec3 p) {
  float n = uFlashWater.x > .999 ? flashFlow(p * uFlash.y, uFlash.z) : mix(flashNoise(p * uFlash.y, uFlash.z), flashFlow(p * uFlash.y, uFlash.z), uFlashWater.x);
  float edge = (1. - smoothstep(0., uFlashSoft.x, abs(n - uFlash.x))) * mix(min(1., .1 / uFlashSoft.x), 1., uFlashWater.x);   // old lines: a wider line spreads the same light, it does not add any
  /* water: the closing LOGO reads as light because it stands in the dark; the drop stands in a bright room, where an even blue wash only flattens the glass into ice. So the light gathers in
     pockets that travel along the bands (a second, slower field), white at their hearts, and the glass between them stays clear. */
  if (uFlashWater.x > .001) {
    edge *= mix(1., smoothstep(.1, .47, flashFlow(p.zxy * uFlash.y * .62 + 3.1, uFlash.z * .8)), uFlashWater.x);
    return mix(uFlashColor, vec3(1.), edge * edge * .85 * uFlashWater.x) * (edge + uFlashSoft.w) * uFlash.w;
  }
  return uFlashColor * (edge + uFlashSoft.w) * uFlash.w;
}
      uniform sampler2D uBackdrop,uSpectrum,uNormalMap;
      uniform samplerCube uEnv;
      uniform mat4 uProjView;
      uniform vec3 uCam,uTint,uShadeColor,uSSSColor,uSkyTop,uSkyLow,uSeaNear,uSeaFar,uSunDir,uSunCol;
      uniform float uIorA,uIorDelta,uIrid,uSceneDepth,uNormalScale,uUvScale,uSceneMix,uReflStr,uFresnelPow,uReflFloor,uEnvRough,uEnvSky,uEnvStudio,uSunSpec,uSunPow,uSunDisc;
      uniform float uFrostBlur,uIridPatch,uBubble,uBubbleScale,uBubbleSize,uCloud,uFrost,uFrostFine,uFrostScale,uRim,uRimPow,uRough,uShade,uSSS,uGraze,uSpecCap,uOpacity;
      varying vec3 vWorld,vNormal,vObj;
      varying vec2 vUv;
      ${GLACIER_GLSL}
      vec3 perturb(vec3 P,vec3 N,vec3 mapN,vec2 uv){
        vec3 q0=dFdx(P),q1=dFdy(P);vec2 st0=dFdx(uv),st1=dFdy(uv);
        vec3 q1perp=cross(q1,N),q0perp=cross(N,q0);
        vec3 T=q1perp*st0.x+q0perp*st1.x,B=q1perp*st0.y+q0perp*st1.y;
        float det=max(dot(T,T),dot(B,B));float sc=det==0.?0.:inversesqrt(det);
        return normalize(T*(mapN.x*sc)+B*(mapN.y*sc)+N*mapN.z);
      }
      vec2 toScreen(vec3 p){vec4 c=uProjView*vec4(p,1.);return c.xy/max(c.w,.001)*.5+.5;}
      vec3 worldEnv(vec3 R){
        float h=clamp(R.y,-1.,1.);
        vec3 sky=mix(uSkyLow,uSkyTop,pow(max(h,0.),.55));
        vec3 sea=mix(uSeaNear,uSeaFar,pow(max(-h,0.),.45));
        return mix(sea,sky,smoothstep(-.02,.02,h))+uSunCol*pow(max(dot(R,uSunDir),0.),900.)*uSunDisc;
      }
      void main(){
        vec2 uv=vUv*uUvScale;
        vec3 Ng=normalize(vNormal);if(!gl_FrontFacing)Ng=-Ng;
        vec3 mapN=texture2D(uNormalMap,uv).xyz*2.-1.;mapN.xy*=uNormalScale;
        mapN.xy+=vec2(sin(vObj.x*2.1+vObj.y*3.4+uLiquidTime*.74),cos(vObj.x*2.7-vObj.y*2.3-uLiquidTime*.63))*.030*uLiquidAmount;
        // Capillary ripples: a smooth secondary scale, no extra texture fetches.
        vec2 cap=vec2(sin(vObj.x*11.3-vObj.y*7.1+uLiquidTime*.46),cos(vObj.x*8.7+vObj.y*12.1-uLiquidTime*.39));
        mapN.xy+=cap*.010*uLiquidAmount;
        mapN=normalize(mapN);
        vec3 N=perturb(vWorld,Ng,mapN,uv),V=normalize(vWorld-uCam);
        vec3 rA=refract(V,N,1./uIorA),rB=refract(V,N,1./(uIorA+uIorDelta));
        vec2 uvA=toScreen(vWorld+rA*uSceneDepth),uvB=toScreen(vWorld+rB*uSceneDepth);
        float jit=fract(52.9829189*fract(.06711056*gl_FragCoord.x+.00583715*gl_FragCoord.y));
        float stp=1./float(SAMPLES),n=jit*stp;vec3 acc=vec3(0.),wsum=vec3(0.);
        for(int i=0;i<SAMPLES;i++){
          vec3 w=texture2D(uSpectrum,vec2(1.-n,.25)).rgb;
          float h1=fract(sin(dot(gl_FragCoord.xy+float(i)*13.7,vec2(12.9898,78.233)))*43758.5453);
          float h2=fract(sin(dot(gl_FragCoord.xy+float(i)*7.3,vec2(39.3468,11.135)))*24634.6345);
          float a=h1*6.28318,rad=sqrt(h2)*uFrostBlur*(.35+.65*uRough);
          vec2 scat=vec2(cos(a),sin(a))*rad;
          acc+=texture2D(uBackdrop,clamp(mix(uvA,uvB,n)+scat,vec2(.001),vec2(.999))).rgb*w;wsum+=w;n+=stp;
        }
        vec3 through=acc/max(wsum,vec3(.001))*uTint;
        through=glacierBody(through,clamp(dot(N,-V),0.,1.),glInner,glFace,vObj);
        float patchNoise=noise3(vec3(vObj.xy*5.2,1.7))*.7+noise3(vec3(vObj.xy*13.1,4.3))*.3;
        vec3 film2=texture2D(uSpectrum,vec2(patchNoise,.75)).rgb;
        through=mix(through,through*film2*1.25,uIridPatch);
        vec3 lit=uTint*(.6+.4*max(0.,dot(N,normalize(vec3(-.32,1.,.45)))));
        vec3 color=mix(lit,through,uSceneMix);
        color=mix(color,uTint*.85,uRough*.35);
        float NdV=clamp(dot(N,-V),0.,1.);
        color+=uSSSColor*min(pow(1.-NdV,3.1)*uSSS,uSpecCap*.55);
        color=mix(color,color*uShadeColor,pow(1.-NdV,1.5)*uShade);
        float veil=noise3(vObj*2.1)*.6+noise3(vObj*5.3+9.)*.4;
        color=mix(color,uTint*.72,smoothstep(.34,.88,veil)*uCloud);
        float drift=smoothstep(.36,.74,noise3(vObj*3.4+21.));
        if(uBubble>.001&&drift>.002){
          vec2 cellv=voronoi3(vObj*uBubbleScale);
          float core=1.-smoothstep(0.,uBubbleSize,cellv.x);
          float shell=smoothstep(uBubbleSize*.55,uBubbleSize,cellv.x)*(1.-smoothstep(uBubbleSize,uBubbleSize*1.5,cellv.x));
          color+=(vec3(.9,.95,1.)*core*core*.55+vec3(1.)*shell*.3)*uBubble*drift;
          color=mix(color,color*.78,core*core*.35*uBubble*drift);
        }
        float grainF=noise3(vObj*34.)*.55+noise3(vObj*71.+5.)*.45;
        color=mix(color,uTint*1.12,smoothstep(.55,.95,grainF)*uFrost);
        float crust=noise3(vObj*uFrostScale)*.6+noise3(vObj*uFrostScale*2.1+13.)*.4;
        color=mix(color,uTint*1.16,smoothstep(.52,.88,crust)*uFrostFine);
        float fres=clamp(uReflFloor+(1.-uReflFloor)*pow(1.-NdV,uFresnelPow),0.,1.);
        float grazeFade=smoothstep(0.,uGraze,NdV);
        vec3 R=reflect(V,N);
        vec3 envRoom=textureCubeLodEXT(uEnv,R,mix(uEnvRough*8.,5.5,uRough)).rgb;
        vec3 env=worldEnv(R)*uEnvSky+envRoom*uEnvStudio;
        vec3 film=texture2D(uSpectrum,vec2(NdV,.75)).rgb;
        float iriMask=pow(1.-NdV,3.)*(.65+.35*noise3(vObj*11.));
        vec3 mirror=env*mix(vec3(1.),film,clamp(uIrid*iriMask,0.,1.));
        color=mix(color,mirror,fres*grazeFade);
        vec3 spec=mirror*max(uReflStr-1.,0.)*fres*grazeFade;
        spec+=vec3(.94,.97,1.)*pow(1.-NdV,uRimPow)*uRim*grazeFade;
        vec3 H=normalize(uSunDir-V);
        spec+=uSunCol*pow(max(dot(N,H),0.),uSunPow)*uSunSpec*grazeFade;
        // A broad shoulder around the tight sun glint keeps the wet highlight continuous.
        spec+=uSunCol*pow(max(dot(N,H),0.),uSunPow*.18)*uSunSpec*.13*grazeFade;
        color=glacierSurface(color,N,V,NdV,R,vObj,glInner,glFace,glOutW);
        color*=exp(-vec3(.085,.027,.012)*pow(1.-NdV,1.6));
        color+=min(spec,vec3(uSpecCap));
        if(uFlash.w>.001){color+=flashLight(vObj);float flashR=1.-clamp(NdV,0.,1.);color+=mix(uFlashColor,vec3(1.),.45)*flashR*flashR*flashR*uFlashRim*uFlash.w;}
        gl_FragColor=vec4(color,uOpacity);
      }
    `});material.userData.glacierGlsl=GLACIER_GLSL;const reliefKeys=["tiles","swell","grain","reliefScale"],reliefInputs=reliefKeys.map(key=>config[key]);let reliefKey=reliefInputs.join("|"),pendingKey=reliefKey,rebakeAt=0;function update({palette,opacity=1,time=0,reducedMotion=!1,sun=null}={}){sun&&config.glOn>.5&&(uniforms.uGlSun.value.copy(sun.dir),uniforms.uSunDir.value.copy(sun.dir),uniforms.uSunCol.value.set(sun.color)),uniforms.uLiquidTime.value=reducedMotion?0:time,uniforms.uLiquidAmount.value=reducedMotion?0:1;for(let i=0;i<floatBindings.length;i++){const binding=floatBindings[i];binding[0].value=config[binding[1]]}for(let i=0;i<colorBindings.length;i++){const binding=colorBindings[i];syncColor(binding,config[binding.key])}if(uniforms.uOpacity.value=opacity,palette)for(let i=0;i<paletteBindings.length;i++){const binding=paletteBindings[i];syncColor(binding,palette[binding.key],binding.scaled?config.mirrorSea:1)}const samples=mobile?4:THREE.MathUtils.clamp(Math.round(config.samples),4,12);material.defines.SAMPLES!==samples&&(material.defines.SAMPLES=samples,material.needsUpdate=!0);let reliefChanged=!1;for(let i=0;i<reliefKeys.length;i++){const value=config[reliefKeys[i]];Object.is(reliefInputs[i],value)||(reliefInputs[i]=value,reliefChanged=!0)}if(reliefChanged){const key2=reliefInputs.join("|");key2!==pendingKey&&(pendingKey=key2,rebakeAt=performance.now()+220)}const key=pendingKey;if(key!==reliefKey&&performance.now()>=rebakeAt){const old=normalMap;normalMap=stoneNormalTexture(),uniforms.uNormalMap.value=normalMap,old.dispose(),reliefKey=key}}function capture(scene,camera,logoSpin){camera.updateMatrixWorld(),uniforms.uCam.value.copy(camera.position),uniforms.uProjView.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);const previous=renderer.getRenderTarget(),visible=logoSpin.visible;try{logoSpin.visible=!1,renderer.setRenderTarget(target),renderer.clear(),renderer.render(scene,camera)}finally{logoSpin.visible=visible,renderer.setRenderTarget(previous)}}function resize(width,height,dpr=1){const scale=Math.min(mobile?.75:1.15,dpr)*Math.min(1,1440/width);target.setSize(Math.max(2,Math.round(width*scale)),Math.max(2,Math.round(height*scale)))}return{material,uniforms,target,update,capture,resize,dispose(){normalMap.dispose(),spectrum.dispose(),cube.dispose(),target.dispose(),material.dispose()}}}