(()=>{"use strict";const html=document.documentElement,q=new URLSearchParams(location.search),host=window.__FLOW2_FINE_JOURNEY__,mode=q.get("riverBake")||(navigator.connection?.saveData?"0":"all");if(!host||!html.hasAttribute("data-river-perf")||mode==="0"||q.get("riverRock")==="0")return;const sample=mode==="sample",base=new URL(".",document.currentScript.src),O15V=html.hasAttribute("data-smooth")&&html.hasAttribute("data-opt1215v")&&q.get("opt1215v")!=="0",O15_CANYON=O15V&&q.get("o15canyon")!=="0",O15_MESH=O15V&&q.get("o15mesh")!=="0",SV_MIRROR=html.hasAttribute("data-sv")&&q.get("svMirror")==="1"&&!O15_CANYON,/* H13 new relief tile, neutral stone colours, wet bank without 2x2 checks */H13=html.hasAttribute("data-h13"),H13_TILE=H13&&q.get("h13tile")!=="0",H13_ATLAS=H13&&q.get("h13atlas")!=="0",H13_QUAD=H13&&q.get("h13quad")!=="0",small=html.dataset.risePhoneCanyon==="on"||window.__FLOW2_QUALITY__?.start!=="high",strata=!sample&&q.get("riverDetail")!=="0",dial=(k,lo,hi,d)=>{const v=parseFloat(q.get(k));return(Number.isFinite(v)?Math.min(hi,Math.max(lo,v)):d).toFixed(3)},kLam=dial("rdLam",0,3,1.4),kFleck=dial("rdFleck",0,3,1.6),kRelief=dial("rdRelief",0,3,1.9),kSeam=dial("rdSeam",0,3,1.7),turf=strata&&q.get("turf")!=="0",tfSlope=+dial("tfSlope",.3,.95,.66),tfSteep=dial("tfSteep",0,1,.5),tfGain=dial("tfGain",.3,2,1),tfWall=+dial("tfWall",0,1,.65),ridge=turf&&!small&&html.hasAttribute("data-ridge-detail"),H13_MOSS=html.hasAttribute("data-h13")&&q.get("h13moss")!=="0",mH=dial("mH",0,1,1),mB=dial("mB",0,1,.55),mO=dial("mO",0,1,.45),mN=dial("mN",0,1,.7),turfGLSL=turf?`
    vec3 soft=texture2D(rbBase,uvBank,3.5).rgb;
    float mossSoft=smoothstep(.006,.04,soft.g-(soft.r+soft.b)*.5);
    float lum=dot(toned,vec3(.3,.55,.15)), lumSoft=dot(soft,vec3(.3,.55,.15));
    float area=max(moss,mossSoft*.9);
    float flat_=smoothstep(${(tfSlope-.12).toFixed(3)},${(tfSlope+.12).toFixed(3)},N0.y);
    float wallPatch=${tfWall.toFixed(3)}*(.55+.9*aNoise(P.xz*.06+vec2(5.3,1.7)+P.y*.05));
    float hold=mix(max(${tfSteep}*smoothstep(.04,.3,-lamina),wallPatch),1.,flat_);
    float k0=area*hold;
    ${H13_MOSS?`/* H13 moss: above the meadow the turf sits on small ledges of the cliff: the beds and the grain already read break its edge */
    float high=smoothstep(5.5,12.,P.y)*${mH};
    float turfK=smoothstep(mix(.3,.40,high),mix(.7,.60,high),k0+fleck*mix(.5,.9,high)+lamina*.7*high)*smoothstep(0.,.08,k0);`:"float turfK=smoothstep(.3,.7,k0+fleck*.5)*smoothstep(0.,.08,k0);"}
    vec3 turfC=mix(vec3(.040,.094,.041),vec3(.072,.106,.046),smoothstep(-.18,.2,lamina))
      *clamp(lum/max(lumSoft,.012),.62,1.4)*(1.+fleck*.7*nearGain)*${tfGain};
    turfC=mix(mix(vec3(dot(turfC,vec3(.3,.55,.15))),turfC,.6)*.62,turfC,flat_);
    /* TURF DETAIL (12-13, client: \u300C\u6211\u8981\u964D\u4F4E\u6548\u80FD \u4F46\u8981\u589E\u52A0\u8CEA\u611F\u7D30\u7BC0\u300D): the turf carries the texture the lone tufts used to give \u2014 drier and
       lusher patches (math noise, no read), clumps and stroke-like grain from the strata reads already made, darker in the folds */
    float tv=aNoise(P.xz*.045+vec2(1.3,7.7))*.65+aNoise(P.xz*.17+vec2(4.1,.6))*.35;
    turfC*=mix(vec3(1.12,1.04,.78),vec3(.84,1.,1.06),smoothstep(.3,.7,tv));
    float clumpT=mix(dz0.b,dx0.b,w)*.6+mix(dz1.b,dx1.b,w)*.4;
    turfC*=mix(.66,1.3,smoothstep(.28,.72,clumpT))*mix(1.,.82,smoothstep(.05,.35,-lamina));
    ${H13_MOSS?`turfC=mix(turfC,vec3(1.02,1.06,.70)*dot(turfC,vec3(.3,.55,.15)),${mO}*high)*mix(1.,${mB},high);
    `:""}toned=mix(mix(toned,vec3(.95,.99,1.07)*(toned.r+toned.b)*.56,area),turfC,turfK);
    moss=turfK*3.;

`:"",turfTail=turf?`
    alpRough=mix(alpRough,.96,turfK); alpWet*=1.-turfK;
    alpN=normalize(mix(alpN,normalize(alpN+vec3(0.,.35,0.)),turfK*.5${H13_MOSS?"*(1.-high)":""}));${H13_MOSS?` alpN=normalize(mix(alpN,vec3(alpN.x,alpN.y*.35,alpN.z),${mN}*high*turfK));`:""}   /* keep the fine relief under the turf (no bare mesh facets) */
`:"",name=sample?"sample":small?"phone":"desk",state={stage:"waiting",name,bytes:0,gpu:0},api=window.__RIVER_BAKE__={state},classicSurface=`
    // Recover the tangent along the river. UV winding reverses on the east bank.
    vec2 cell = vRiverUV.xy;
    vec3 px = dFdx(P), py = dFdy(P);
    vec2 dx = dFdx(cell), dy = dFdy(cell);
    vec3 T = (px*dy.y - py*dx.y)*sign(dx.x*dy.y-dx.y*dy.x);
    T -= N0*dot(T,N0);
    T = length(T)>1e-11 ? normalize(T) : normalize(cross(N0,vec3(0.01,0.99,0.03)));
    vec3 B = cross(N0,T)*vRiverUV.z;
    vec2 uvBank = ${sample?"vec2((cell.x*660.-190.)/75.,cell.y)":"vec2(cell.x,(vRiverUV.z<0.?.5:0.)+.5*(.015625+.96875*cell.y))"};
    vec3 orm = texture2D(rbORM,uvBank).rgb;
    alpAlbedo = texture2D(rbBase,uvBank).rgb * mix(.87,1.065,orm.r);
    vec3 tn = texture2D(rbNormal,uvBank).xyz*2.-1.;
    // Sub-texel mineral grain follows world coordinates, independent of UV stretch.
    float dist=length(cameraPosition-P);
    float rockReady=clamp(uV3Rk.x*uV3Rk.y,0.,1.);
    float stone=(1.-smoothstep(.58,.96,N0.y))*rockReady;
    float nearGain=1.-smoothstep(120.,440.,dist);
    float dip=P.y+dot(P.xz,vec2(.085,-.06))+
        (aNoise(P.xz*.016+vec2(2.7,9.1))-.5)*16.+(aNoise(P.xz*.06+vec2(6.3,1.2))-.5)*3.;
    vec2 xz=N0.xz*N0.xz;
    float w=xz.x/max(xz.x+xz.y,.0001);
    vec2 a=vec2(P.z,dip)/9., b=vec2(P.x,dip)/9.+vec2(.37,.61);
    vec3 grain=mix(texture2D(v3RockC,b).rgb,texture2D(v3RockC,a).rgb,w);
    float grainL=dot(grain/max(uV3Mean,vec3(.01)),vec3(.21,.72,.07));
    mat2 rot=mat2(.96,.28,-.28,.96);
    vec2 c=rot*vec2(P.z,dip*1.15)/34.+vec2(.13,.42);
    vec2 d=rot*vec2(P.x,dip*1.15)/34.+vec2(.71,.19);
    vec3 layer=mix(texture2D(v3RockC,d).rgb,texture2D(v3RockC,c).rgb,w);
    float layerL=dot(layer/max(uV3Mean,vec3(.01)),vec3(.21,.72,.07));
    float contrast=mix(1.,grainL,nearGain)*layerL;
    alpAlbedo*=mix(1.,clamp(1.+(contrast-1.)*1.15,.35,1.75),stone);
    vec3 wall=normalize(mat3(T,B,N0)*vec3(tn.xy,max(.12,tn.z)));
    vec4 x=texture2D(v3RockN,a),z=texture2D(v3RockN,b);
    vec2 xx=vec2(x.r,mix(x.g,x.a,uV3Rk4.w))*2.-1.;
    vec2 zz=vec2(z.r,mix(z.g,z.a,uV3Rk4.w))*2.-1.;
    vec3 micro=mix(vec3(zz.x,zz.y*uV3Rk3.w,0.),vec3(0.,xx.y*uV3Rk3.w,xx.x),w);
    vec4 cx=texture2D(v3RockN,c),dz=texture2D(v3RockN,d);
    vec2 nx=transpose(rot)*(vec2(cx.r,mix(cx.g,cx.a,uV3Rk4.w))*2.-1.);
    vec2 nz=transpose(rot)*(vec2(dz.r,mix(dz.g,dz.a,uV3Rk4.w))*2.-1.);
    micro=micro*nearGain+mix(vec3(nz.x,nz.y*uV3Rk3.w,0.),vec3(0.,nx.y*uV3Rk3.w,nx.x),w)*.85;
    vec3 relief=wall+(micro-N0*dot(N0,micro))*stone*1.15;
    float cavity;
    alpN=aTriNv(alpineErosion,P/41.+vec3(.83,0.,.41),normalize(relief),aTriW(N0),.82,.4,cavity);
    alpWet = 1.-smoothstep(.4,5.,P.y);
    alpRough = orm.g;
    alpSnow = 0.; alpGrass = 0.; alpField = 0.;
  `,surface=strata?classicSurface.slice(0,classicSurface.indexOf("    vec3 orm"))+`    // Baked albedo already includes the large-scale occlusion.
    vec4 rockBase=texture2D(rbBase,uvBank);
    vec3 tn=texture2D(rbNormal,uvBank).xyz*2.-1.;
    vec3 wall=normalize(mat3(T,B,N0)*vec3(tn.xy,max(.12,tn.z)));

    // Packed tile stores both normal slopes and neutral mineral brightness.
    // The same four texture reads supply the color and the relief.
    float dist=length(cameraPosition-P);
    float nearGain=1.-smoothstep(85.,285.,dist);
    float wallAmount=1.-smoothstep(.65,.98,N0.y);
    float wet=1.-smoothstep(.4,5.,P.y);
    float dip=P.y+dot(P.xz,vec2(.085,-.06))+(aNoise(P.xz*.023+vec2(2.7,9.1))-.5)*12.;
    vec2 weights=N0.xz*N0.xz;
    float w=weights.x/max(weights.x+weights.y,.0001);
    vec2 x=vec2(P.z,dip), z=vec2(P.x,dip);
    vec3 dx0=texture2D(rbStrata,x/8.+vec2(.14,.37)).rgb;
    vec3 dz0=texture2D(rbStrata,z/8.+vec2(.37,.61)).rgb;
    mat2 rotation=mat2(.96,.28,-.28,.96);
    vec3 dx1=texture2D(rbStrata,rotation*(x*vec2(1.,1.22))/34.+vec2(.13,.42)).rgb;
    vec3 dz1=texture2D(rbStrata,rotation*(z*vec2(1.,1.22))/34.+vec2(.71,.19)).rgb;
    float lamina=mix(dz1.b,dx1.b,w)-.5;
    float fleck=mix(dz0.b,dx0.b,w)-.5;
    float contrast=clamp((1.+lamina*${ridge?"3.42":"3.15"}*${kLam})*(1.+fleck*2.75*${kFleck}*nearGain),.36,1.85);
    vec2 px0=dx0.rg*2.-1., pz0=dz0.rg*2.-1.;
    vec2 px1=transpose(rotation)*(dx1.rg*2.-1.);
    vec2 pz1=transpose(rotation)*(dz1.rg*2.-1.);
    vec2 sx=px1*.88+px0*nearGain*.72*${kFleck}, sz=pz1*.88+pz0*nearGain*.72*${kFleck};
    vec3 relief=mix(vec3(sz.x,sz.y,0.),vec3(0.,sx.y,sx.x),w);
    vec3 n=normalize(wall+(relief-N0*dot(N0,relief))*wallAmount*${ridge?"1.34":"1.27"}*${kRelief});
    float cavity;
    alpN=aTriNv(alpineErosion,P/33.+vec3(.83,0.,.41),n,aTriW(N0),1.05,.39,cavity);

    // Cold shadow in the seams and a little more depth in the damp slate.
    float seam=wallAmount*smoothstep(.075,.34,-lamina);
    float ripple=1.-min(.6,seam*${ridge?".213":".18"}*${kSeam});
    vec3 toned=mix(rockBase.rgb,rockBase.rgb*vec3(.90,1.01,1.06),min(1.,wet*seam*.8*${kSeam}));
    float moss=smoothstep(.012,.055,toned.g-(toned.r+toned.b)*.5);
${turfGLSL}    alpAlbedo=toned*mix(1.,contrast*ripple,wallAmount*(1.-.18*moss));
    alpRough=clamp(rockBase.a+seam*.09+fleck*.10*nearGain-wet*(.06+max(fleck,0.)*.14),.28,1.);
    alpWet=wet;
${turfTail}    alpSnow=0.; alpGrass=0.; alpField=0.;
`:classicSurface,o15Surface=strata&&(O15_CANYON||SV_MIRROR)?classicSurface.slice(0,classicSurface.indexOf("    vec3 orm"))+`    // OPT 12-15V (o15canyon): mirror fast-path + weight/distance-gated textureGrad strata & triplanar erosion.
    vec4 rockBase=texture2D(rbBase,uvBank);
    vec3 tn=texture2D(rbNormal,uvBank).xyz*2.-1.;
    vec3 wall=normalize(mat3(T,B,N0)*vec3(tn.xy,max(.12,tn.z)));
    float wet=1.-smoothstep(.4,5.,P.y);
    if(uAlpMirror>.5){
      alpAlbedo=rockBase.rgb;
      alpN=wall;
      alpRough=rockBase.a;
      alpWet=wet;
      alpSnow=0.; alpGrass=0.; alpField=0.;
    }else{
      float dist=length(cameraPosition-P);
      float nearGain=1.-smoothstep(85.,285.,dist);
      float wallAmount=1.-smoothstep(.65,.98,N0.y);
      float dip=P.y+dot(P.xz,vec2(.085,-.06))+(aNoise(P.xz*.023+vec2(2.7,9.1))-.5)*12.;
      vec2 weights=N0.xz*N0.xz;
      float w=weights.x/max(weights.x+weights.y,.0001);
      vec2 x=vec2(P.z,dip), z=vec2(P.x,dip);
      mat2 rotation=mat2(.96,.28,-.28,.96);
      vec2 dUx=dFdx(x), dUy=dFdy(x), dZx=dFdx(z), dZy=dFdy(z);
      vec3 dx0=vec3(.5), dz0=vec3(.5);
      if(nearGain>.004){
        if(w>.004) dx0=textureGrad(rbStrata,x/8.+vec2(.14,.37),dUx/8.,dUy/8.).rgb;
        if(w<.996) dz0=textureGrad(rbStrata,z/8.+vec2(.37,.61),dZx/8.,dZy/8.).rgb;
      }
      vec3 dx1=vec3(.5), dz1=vec3(.5);
      if(w>.004) dx1=textureGrad(rbStrata,rotation*(x*vec2(1.,1.22))/34.+vec2(.13,.42),rotation*(dUx*vec2(1.,1.22))/34.,rotation*(dUy*vec2(1.,1.22))/34.).rgb;
      if(w<.996) dz1=textureGrad(rbStrata,rotation*(z*vec2(1.,1.22))/34.+vec2(.71,.19),rotation*(dZx*vec2(1.,1.22))/34.,rotation*(dZy*vec2(1.,1.22))/34.).rgb;
      float lamina=mix(dz1.b,dx1.b,w)-.5;
      float fleck=mix(dz0.b,dx0.b,w)-.5;
      float contrast=clamp((1.+lamina*${ridge?"3.42":"3.15"}*${kLam})*(1.+fleck*2.75*${kFleck}*nearGain),.36,1.85);
      vec2 px0=dx0.rg*2.-1., pz0=dz0.rg*2.-1.;
      vec2 px1=transpose(rotation)*(dx1.rg*2.-1.);
      vec2 pz1=transpose(rotation)*(dz1.rg*2.-1.);
      vec2 sx=px1*.88+px0*nearGain*.72*${kFleck}, sz=pz1*.88+pz0*nearGain*.72*${kFleck};
      vec3 relief=mix(vec3(sz.x,sz.y,0.),vec3(0.,sx.y,sx.x),w);
      vec3 n=normalize(wall+(relief-N0*dot(N0,relief))*wallAmount*${ridge?"1.34":"1.27"}*${kRelief});
      float cavity;
      vec3 ep=P/33.+vec3(.83,0.,.41), epx=px/33., epy=py/33., tw=aTriW(N0);
      vec3 ea=tw.x>.01?textureGrad(alpineErosion,vec2(ep.z,ep.y*.39),vec2(epx.z,epx.y*.39),vec2(epy.z,epy.y*.39)).xyz:vec3(.5,.5,1.);
      vec3 eb=tw.y>.01?textureGrad(alpineErosion,ep.xz,epx.xz,epy.xz).xyz:vec3(.5,.5,1.);
      vec3 ec=tw.z>.01?textureGrad(alpineErosion,vec2(ep.x,ep.y*.39),vec2(epx.x,epx.y*.39),vec2(epy.x,epy.y*.39)).xyz:vec3(.5,.5,1.);
      alpN=aTriMix(ea,eb,ec,n,tw,1.05,cavity);

      float seam=wallAmount*smoothstep(.075,.34,-lamina);
      float ripple=1.-min(.6,seam*${ridge?".213":".18"}*${kSeam});
      vec3 toned=mix(rockBase.rgb,rockBase.rgb*vec3(.90,1.01,1.06),min(1.,wet*seam*.8*${kSeam}));
      float moss=smoothstep(.012,.055,toned.g-(toned.r+toned.b)*.5);
${turfGLSL}      alpAlbedo=toned*mix(1.,contrast*ripple,wallAmount*(1.-.18*moss));
      alpRough=clamp(rockBase.a+seam*.09+fleck*.10*nearGain-wet*(.06+max(fleck,0.)*.14),.28,1.);
      alpWet=wet;
${turfTail}      alpSnow=0.; alpGrass=0.; alpField=0.;
    }
`:null;/* H13 quad: a constant floor instead of the per-quad normal variance (it was at its cap and drew 2x2 squares) */function h13Quad(t){const a="vec3 nDx=dFdx(normal),nDy=dFdy(normal);",b="min(.25+.2*wetM,.5*(dot(nDx,nDx)+dot(nDy,nDy)))";return H13_QUAD&&strata&&t.split(a).length===2&&t.split(b).length===2?t.replace(a,"").replace(b,"(.10+.10*wetM)"):t}function patch(s,maps){const f=s.fragmentShader,v=s.vertexShader,from=f.indexOf("float foot=",f.indexOf("vec3 P=tWorld;")),begin=f.lastIndexOf("#ifdef ALP_OPT3",from),end=f.indexOf("diffuseColor.rgb*=alpAlbedo;",from);if(begin<f.indexOf("vec3 P=tWorld;")||end<=from||!f.includes("#define ALP_BANK")||!f.includes("v3RockN")||!f.includes("vec3 aTriNv(")||!v.includes("#include <begin_vertex>"))return!1;const useO15=!!(o15Surface&&f.includes("uAlpMirror")&&f.includes("vec3 aTriMix("));return s.vertexShader=`attribute vec3 aRiverUV; varying vec3 vRiverUV;
`+v.replace("#include <begin_vertex>",`#include <begin_vertex>
 vRiverUV=aRiverUV;`),s.fragmentShader="uniform sampler2D rbBase,rbNormal,"+(strata?"rbStrata":"rbORM")+`; varying vec3 vRiverUV;
`+f.slice(0,begin)+(useO15?o15Surface:surface)+h13Quad(f.slice(end)),["rbBase","rbNormal",strata?"rbStrata":"rbORM"].forEach((k,i)=>{s.uniforms[k]={value:maps[i]}}),useO15&&(state.o15Shader="mirror-fast+sparse-strata"),!0}function buildAdaptiveBankIndex(T,rows,cols,west){const splitJ=Math.min(16,cols-3),stitchJ=splitJ+2,out=[],pushQuad=(a,a1,b,b1)=>{west?out.push(a,b,a1,b,b1,a1):out.push(a,a1,b,b,a1,b1)};for(let i=0;i<rows-1;i++){const r0=i*cols,r1=r0+cols;for(let j=0;j<splitJ;j++)pushQuad(r0+j,r0+j+1,r1+j,r1+j+1)}const evenI=rows-1-(rows-1&1);for(let i=0;i<evenI;i+=2){const p00=i*cols+splitJ,p10=(i+1)*cols+splitJ,p20=(i+2)*cols+splitJ,p02=i*cols+stitchJ,p22=(i+2)*cols+stitchJ;west?out.push(p00,p10,p02,p10,p22,p02,p10,p20,p22):out.push(p00,p02,p10,p10,p02,p22,p10,p22,p20)}if(evenI<rows-1){const r0=evenI*cols,r1=(rows-1)*cols;pushQuad(r0+splitJ,r0+stitchJ,r1+splitJ,r1+stitchJ)}const cs=[],rs=[];for(let j=stitchJ;j<cols-1;j+=2)cs.push(j);cs[cs.length-1]!==cols-1&&cs.push(cols-1);for(let i=0;i<rows-1;i+=2)rs.push(i);rs[rs.length-1]!==rows-1&&rs.push(rows-1);for(let ii=0;ii<rs.length-1;ii++){const r0=rs[ii]*cols,r1=rs[ii+1]*cols;for(let jj=0;jj<cs.length-1;jj++)pushQuad(r0+cs[jj],r0+cs[jj+1],r1+cs[jj],r1+cs[jj+1])}return new T.BufferAttribute(new Uint32Array(out),1)}async function load(T,r,format){const prefix=format==="webp"&&!sample&&q.get("riverFmt")!=="webp"?"phone":name,files=(strata?["strata-"+prefix+"-color"+(/* H13 */H13_ATLAS&&format==="ktx2"&&prefix==="desk"?"-h13":""),"strata-"+prefix+"-normal",prefix==="phone"?"strata-tile-phone":/* H13 */H13_TILE&&format==="ktx2"?"strata-tile-h13":"strata-tile"]:["base","normal","orm"].map(k=>prefix+"-"+k)).map(k=>new URL(k+"."+format,base).href);let loader;const made=[];try{if(format==="ktx2"){const{KTX2Loader}=await import("three/addons/loaders/KTX2Loader.js");loader=new KTX2Loader().setTranscoderPath("./vendor/three@0.170.0/examples/jsm/libs/basis/").setWorkerLimit(2).detectSupport(r)}const jobs=await Promise.allSettled(files.map(async(url,i)=>{const res=await fetch(url,O15_CANYON?void 0:{priority:"low"});if(!res.ok)throw Error("HTTP "+res.status);const data=await res.arrayBuffer();state.bytes+=data.byteLength;let t;if(loader){if(t=await new Promise((resolve,reject)=>loader.parse(data,resolve,reject)),!t.isCompressedTexture||t.mipmaps.length<2)throw t.dispose(),Error("uncompressed")}else{const bitmap=await createImageBitmap(new Blob([data],{type:"image/webp"}),{colorSpaceConversion:"none",premultiplyAlpha:"none"});t=new T.Texture(bitmap)}return made.push(t),t.flipY=!1,t.generateMipmaps=!loader,strata&&i===2&&(t.wrapS=t.wrapT=T.RepeatWrapping),t.minFilter=T.LinearMipmapLinearFilter,t.colorSpace=i===0?T.SRGBColorSpace:T.NoColorSpace,t.anisotropy=Math.min(4,r.capabilities.getMaxAnisotropy()),t.needsUpdate=!0,t})),bad=jobs.find(x=>x.status==="rejected");if(bad)throw bad.reason;return state.format=format,state.name=prefix,state.strata=strata,jobs.map(x=>x.value)}catch(e){for(const t of made)t.dispose(),t.image?.close?.();throw e}finally{loader?.dispose()}}async function install({THREE:T,renderer:r,canyon,lite}){if(lite||!r||!canyon||!window.__FLOW2_VALLEY3_ROCK__){state.stage="original";return}const banks=canyon.scene.children.filter(o=>o.userData?.rim&&/shore detail/.test(o.name)).sort((a,b)=>a.name.localeCompare(b.name)*-1);if(banks.length!==2||banks.some(b=>b.userData.rim.rows!==661||b.userData.rim.columns!==85||b.geometry.attributes.position.count!==56185||b.geometry.index.count!==332640||b.geometry.groups.length)){state.stage="grid mismatch";return}const original=banks[0].material,frame=()=>new Promise(go=>requestAnimationFrame(go));let maps,m;try{if(state.stage="textures",!sample&&q.get("riverFmt")!=="webp"&&["EXT_texture_compression_bptc","WEBGL_compressed_texture_astc","WEBGL_compressed_texture_etc"].some(ext=>r.extensions.has(ext)))try{maps=await load(T,r,"ktx2")}catch(e){state.retry=String(e)}maps||(maps=await load(T,r,"webp"));for(const t of maps)await frame(),r.initTexture(t),state.gpu+=t.isCompressedTexture?t.mipmaps.reduce((n,l)=>n+l.data.byteLength,0):Math.round(t.image.width*t.image.height*16/3);for(let side=0;side<2;side++){const a=new Float32Array(168555);for(let i=0;i<661;i++)for(let j=0;j<85;j++){const k=(i*85+j)*3;a[k]=i/660,a[k+1]=j/84,a[k+2]=side?-1:1}banks[side].geometry.setAttribute("aRiverUV",new T.BufferAttribute(a,3))}state.stage="compile",m=original.clone(),m.name="River \u2022 Cycles",m.defaultAttributeValues=original.defaultAttributeValues,m.onBeforeRender=original.onBeforeRender,m.onBeforeCompile=function(s,rend){original.onBeforeCompile.call(this,s,rend),state.patched=patch(s,maps)},m.customProgramCacheKey=()=>original.customProgramCacheKey()+"|cycles-"+name+(strata?"-strata":"")+(O15_CANYON?"-o15":"")+(SV_MIRROR?"-svm":"");const proxy=new T.Mesh(banks[0].geometry,m),rt=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType});O15_CANYON&&(proxy.receiveShadow=banks[0].receiveShadow);const target=r.getRenderTarget();let link;try{r.setRenderTarget(rt),link=r.compileAsync(proxy,canyon.camera,canyon.scene)}finally{r.setRenderTarget(target),rt.dispose()}await link;const prog=r.properties.get(m)?.currentProgram?.program,gl=r.getContext();if(!state.patched||!prog||!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error("bank shader unavailable");const t0=performance.now();for(;sample&&banks.some(b=>b.material!==original);){if(performance.now()-t0>45e3)throw Error("original walls unavailable");await frame()}const west=banks[0].geometry,drawGroups=count=>{const coarse=count===83160,stride=(coarse?42:84)*6,lo=(coarse?95:190)*stride,hi=(coarse?132:265)*stride;west.clearGroups(),west.addGroup(0,lo,0),west.addGroup(lo,hi-lo,1),west.addGroup(hi,count-hi,0)};if(sample){const setIndex=west.setIndex;west.setIndex=function(index){const result=setIndex.call(this,index);return state.stage==="active"&&drawGroups(this.index.count),result}}const set=on=>{if(sample)west.clearGroups(),on&&drawGroups(west.index.count),banks[0].material=on?[original,m]:original;else for(const b of banks)b.material=on?m:original;state.stage=on?"active":"off"};if(sample||q.get("riverCompare")==="1"?api.set=set:api.covers=meshes=>meshes.length===2&&meshes.every(o=>banks.includes(o)&&o.material===m),set(!0),state.at=Math.round(performance.now()),O15_MESH&&!sample){const applyAdaptive=()=>{let totalTris=0;for(const b of banks){const rim=b.userData?.rim;if(!rim||b.userData.o15AdaptiveIndex)continue;b.userData.fullIndex=b.geometry.index;const adaptive=buildAdaptiveBankIndex(T,rim.rows,rim.columns,/^West/.test(b.name||""));b.userData.o15AdaptiveIndex=adaptive,b.geometry.setIndex(adaptive),totalTris+=adaptive.count/3}totalTris&&(state.o15BankTris=totalTris)},G=window.__FLOW2_GRASS__;G&&(G.ground||G.whenReady)&&!/^(off|not |no |failed)/.test(G.state?.grass||"")?Promise.race([G.ground,G.whenReady,new Promise(go=>setTimeout(go,8e3))]).then(applyAdaptive):applyAdaptive()}}catch(e){m?.dispose();for(const t of maps||[])t.dispose(),t.image?.close?.();state.stage="fallback",state.error=String(e),console.warn("River bake fallback",state.error)}}const before=host.canyon;host.canyon=function(handles){const result=before?.call(this,handles),done=install(handles);if(O15_CANYON&&(api.ready=done,handles?.canyon&&(q.get("rise")==="0"||q.has("view")))){const prevReady=handles.canyon.ready,capReady=Promise.race([done,new Promise(go=>setTimeout(go,4e3))]);handles.canyon.ready=prevReady?Promise.all([prevReady,capReady]):capReady}return result}})();