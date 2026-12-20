(()=>{"use strict";const Q=new URLSearchParams(location.search),O11C3=typeof document=="object"&&document.documentElement.hasAttribute("data-opt1211c")&&Q.get("opt1211c")!=="0"&&Q.get("o11c3")!=="0",O15V=typeof document=="object"&&document.documentElement.hasAttribute("data-smooth")&&(document.documentElement.hasAttribute("data-opt1215v")&&Q.get("opt1215v")!=="0"||document.documentElement.hasAttribute("data-o15p")&&Q.get("o15p")!=="0");let O15_VEG=!1;const SV_PLANTS=typeof document=="object"&&document.documentElement.hasAttribute("data-sv")&&(Q.get("svPlants")==="1"||document.documentElement.hasAttribute("data-an-phone")&&Q.get("svPlants")!=="0"),canyonCovered=()=>document.hidden||window.__FLOW2_COVER__===!0||window.__FLOW2_TEX_ENGINE__?.state?.covered===!0&&!window.__FLOW2_FOREST_ATLAS__?.override?.on;if(Q.get("plants")==="0"||Q.get("grass")==="0")return;const BKFIX=document.documentElement.hasAttribute("data-flow2-opt")&&!/^(0|post)$/.test(Q.get("bkfix")||""),bkFix=f=>{const R=[["diffuseColor.rgb=vPlCol;","diffuseColor.rgb=max(vPlCol,vec3(0.));"],["diffuseColor.rgb*=mix(.86,1.08,1.-abs(vPlLoc.x)*1.6)+rib*.12;","diffuseColor.rgb*=mix(.86,1.08,1.-min(abs(vPlLoc.x),.5)*1.6)+rib*.12;"],["*.42*vPlT*","*.42*max(vPlT,0.)*"],["#include <dithering_fragment>",`gl_FragColor.rgb=max(gl_FragColor.rgb,vec3(0.));
#include <dithering_fragment>`]];let n=0;for(const[a,b]of R)f.split(a).length===2&&(f=f.replace(a,()=>b),n++);return(window.__FLOW2_BK__||={}).plants=n===R.length?"on":"partly on ("+n+" of "+R.length+" anchors)",f},SHRUB_MODE=/^(old|shelf)$/.test(Q.get("shrubs")||"")?Q.get("shrubs"):"none",OLD_SHRUBS=SHRUB_MODE==="old",SHRUB_UP=OLD_SHRUBS?[.55,.6]:[.8,.8],QL=window.__FLOW2_QUALITY__?.canyon||window.__FLOW2_QUALITY__,QSTART=QL?.start||"high";if(QSTART==="low")return;const QF={high:{dens:1,reach:1,shrubs:1,on:1,plant:{reeds:1,ferns:1,shrubs:1,hangers:1}},medium:{dens:.5,reach:.72,shrubs:.75,on:1,plant:{reeds:.6,ferns:.5,shrubs:.75,hangers:.5}},low:{dens:0,reach:.5,shrubs:0,on:0,plant:{reeds:0,ferns:0,shrubs:0,hangers:0}}},qStart=QF[QSTART]||QF.high,qNow=()=>QF[QL?.level]||qStart,DEFAULTS={amount:1,turfTexture:1,tussockShade:1,straw:1,damp:1,moss:1,mossStreaks:1,mossColour:"#3d5326",strawColour:"#a39567",reeds:1,reedHeight:1,reedBeds:1,reedColour:"#7c8e50",plumeColour:"#968579",rushColour:"#3a5530",sedgeColour:"#6f8c47",ferns:1,fernSize:1,fernColour:"#5c8a3e",leafColour:"#3f6a34",shrubs:1,shrubSize:1,shrubColour:"#24391f",willowColour:"#4b5b41",seeds:1,seedColour:"#6b5a48",hangers:1,dry:.3,wind:1},clone=v=>JSON.parse(JSON.stringify(v)),T=clone(DEFAULTS),KEY="flow2-plants-tune-1",take=from=>{if(!(!from||typeof from!="object")){from.plants&&typeof from.plants=="object"&&(from=from.plants);for(const k of Object.keys(DEFAULTS)){const v=from[k],d=DEFAULTS[k];v!=null&&typeof v==typeof d&&(typeof v!="number"||Number.isFinite(v))&&(T[k]=v)}}};try{take(JSON.parse(localStorage.getItem(KEY)||"null"))}catch{}try{Q.get("plantsTune")&&take(JSON.parse(Q.get("plantsTune")))}catch{}Q.get("turf")!=="0"&&document.documentElement.hasAttribute("data-river-perf")&&(T.hangers=Math.min(T.hangers,.5));const state={plants:"waiting for the grass",ready:!1,wall:"-",quality:QSTART};QL?.on?.(({level})=>{state.quality=QSTART+" (now "+level+")"});let resolveReady;const whenReady=new Promise(r=>{resolveReady=r}),cl=(v,a,b,d)=>(v=+v,Number.isFinite(v)?Math.min(b,Math.max(a,v)):d),lin=hex=>{const m=/^#([0-9a-f]{6})$/i.exec(hex||""),n=m?parseInt(m[1],16):8421504;return[n>>16&255,n>>8&255,n&255].map(c=>(c/=255,c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4)))},UW={uPlG:{value:[0,1,1,1]},uPlG2:{value:[1,1,1,0]},uPlMossC:{value:lin(DEFAULTS.mossColour)},uPlStrawC:{value:lin(DEFAULTS.strawColour)}},WALL_PARS=`
uniform vec4 uPlG,uPlG2;uniform vec3 uPlMossC,uPlStrawC;
/* the blades' tussocks, read as the blades read them (flow2-grass.js f2gClump) */
float plClump(vec2 xz,float foot){float c=smoothstep(.2,.8,f2gT(mat2(.6,.8,-.8,.6)*xz+vec2(3.,7.),19.,foot)*.6+f2gT(xz+vec2(11.,5.),7.,foot)*.4);return c*c*(1.+.5*smoothstep(.55,.85,f2gT(xz+vec2(40.,2.),61.,foot)));}
`,WALL_TURF=`
          if(uPlG.x>.001){
            float plSh=1.-f2gSide;
            /* the turf's own texture: dark gaps and lit clumps at blade scale, its normal catching the sun */
            float plTx=uPlG.y*uPlG.x*(1.-.45*f2gSide);
            f2gC*=mix(vec3(1.),clamp(pow(lumR,1.35),.38,1.75)*mix(vec3(1.),chromR,.22),plTx);
            f2gNt=normalize(mix(f2gNt,Nturf,.8*plTx));
            f2gNt=normalize(mix(f2gNt,normalize(mix(Nr,N0,.5)+vec3(0.,.25,0.)),.6*f2gSide*uPlG.x));
            f2gC*=mix(1.,.86,f2gSide*uPlG.x);
            /* darker under the tussocks (where the blades stand thickest) */
            f2gC*=1.-.34*uPlG2.z*uPlG.x*smoothstep(.3,.9,plClump(P.xz,foot))*plSh;
            /* straw where the turf runs out, a little bare soil in it (more near the water and at the edges) */
            float plE=1.-smoothstep(.5,.68,f2gM);
            float plDry=smoothstep(.35,.75,f2gT(P.xz*1.7+vec2(13.,5.),9.,foot));
            f2gC=mix(f2gC,uPlStrawC*(.55+.45*clamp(lumR,.5,1.5))*mix(.75,1.05,f2gN.y),uPlG.w*uPlG.x*plSh*clamp(plE*.85+plDry*.25*f2gP.x,0.,.9));
            float plSoil=smoothstep(.62,.8,f2gT(P.xz*2.3+vec2(7.,21.),6.,foot)+plE*.25+(1.-smoothstep(1.3,2.6,P.y))*.18);
            f2gC=mix(f2gC,f2gC*vec3(.62,.55,.47),uPlG.w*uPlG.x*plSh*plSoil*.75);
            /* damper, darker and a little cooler towards the water */
            float plWet=(1.-smoothstep(1.25,2.7,P.y))*uPlG2.x*uPlG.x*plSh;
            f2gC*=mix(vec3(1.),vec3(.7,.76,.74),plWet);f2gR=mix(f2gR,.78,plWet*.7);
          }
`,WALL_ROCK=`
      if(uPlG.x>.001&&P.y>1.&&P.y<44.&&foot<1.2){
        float plOn=uPlG.x*(1.-f2gKo);
        /* moss cushions on the stone of the wall foot and the shelves' risers: rounded pads (a reading laid on the face itself),
           domed (lighter in the middle), only where water is near and the face is not overhanging */
        if(P.y<7.&&N0.y>-.2){
          vec2 plU=vec2(P.x+P.z*.71,P.y*1.25+P.z*.37);
          float plPad=f2gT(plU+vec2(5.,2.),6.5,foot)*.65+f2gT(plU*1.9+vec2(1.,8.),6.5,foot)*.35;
          float plBand=smoothstep(1.15,1.6,P.y)*(1.-smoothstep(3.,5.5,P.y))*smoothstep(-.1,.4,N0.y);
          float plM=smoothstep(.64,.74,plPad+plBand*.12-.1*max(eroH,0.)*4.)*plBand*uPlG.z*plOn*smoothstep(.1,.45,alpN.y);
          if(plM>.001){
            float plDome=smoothstep(.56,.9,plPad);
            vec3 plC=uPlMossC*mix(.55,1.15,plDome)*clamp(pow(aLuma(rock)/rockFlatL,.6),.6,1.3)*mix(.85,1.1,clamp(lumR,.6,1.4));
            alpAlbedo=mix(alpAlbedo,plC,plM);alpRough=mix(alpRough,.97,plM);alpWet*=1.-plM*.8;
            alpN=normalize(mix(alpN,normalize(alpN+N0*.6+vec3(0.,.35,0.)),plM*.7));
          }
        }
        /* moss streaks where water runs: down the fine gullies of the lower walls (dark olive, thin, broken along their length) */
        #ifdef PL_STREAKS
        if(N0.y<.75&&P.y>2.5){
          vec2 plV=vec2(P.x+P.z*.71,P.y*.22+P.z*.11);
          float plS=f2gT(plV+vec2(17.,3.),11.,foot);
          float plRun=smoothstep(.62,.8,plS)*smoothstep(-.02,-.14,gullyH*.35+eroH)*(1.-smoothstep(16.,40.,P.y))*smoothstep(2.5,4.,P.y);
          float plMs=plRun*uPlG2.y*plOn*(1.-smoothstep(.35,1.2,foot));
          alpAlbedo=mix(alpAlbedo,alpAlbedo*vec3(.6,.74,.5),plMs*.85);
        }
        #endif
      }
`,api=window.__FLOW2_PLANTS__={tune:T,defaults:clone(DEFAULTS),state,whenReady,wall:{version:QSTART==="high"?2:3,pars:(QSTART==="high"?`#define PL_STREAKS
`:"")+WALL_PARS,turf:WALL_TURF,rock:WALL_ROCK,uniforms:UW,state:"waiting for the walls",needs:["float mossM=0.,soilM=0.,lumR=1.","vec3 chromR=vec3(1.),Nturf=Ng","float gullyH=0.","float eroH=0.","float rockFlatL=","vec3 rock=","float aLuma("]}},G=window.__FLOW2_GRASS__;if(!G||!G.ground){state.plants="no grass module: nothing planted";return}const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)},h2=(x,y)=>{let n=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)|0;return n=Math.imul(n^n>>>13,1274126177),((n^n>>>16)>>>0)/4294967296},vnoise=(x,y)=>{const xi=Math.floor(x),yi=Math.floor(y),fx=x-xi,fy=y-yi,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy),a=h2(xi,yi),b=h2(xi+1,yi),c=h2(xi,yi+1),d=h2(xi+1,yi+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v},rng=seed=>()=>{seed=seed+1831565813|0;let t=Math.imul(seed^seed>>>15,1|seed);return t=t+Math.imul(t^t>>>7,61|t)^t,((t^t>>>14)>>>0)/4294967296},nextFrame=()=>new Promise(r=>{let done=!1;const go=()=>{done||(done=!0,r())};requestAnimationFrame(go),setTimeout(go,160)}),pageLive=()=>!!document.body?.classList.contains("is-ready")&&document.documentElement.dataset.flow2Still!=="on",slicer=()=>{let t=performance.now(),worst=0;return{get worst(){return worst},mark(){t=performance.now()},async rest(force){const d=performance.now()-t,live2=pageLive();(d>(live2?4:7)||force)&&(worst=Math.max(worst,d),await nextFrame(),t=performance.now())}}},reduced=matchMedia("(prefers-reduced-motion: reduce)"),K={REED:0,REEDLEAF:1,RUSH:2,SEDGE:3,FERN:4,LEAF:5,HANG:6,MASS:7},LAST=560;async function rockFootprints(){const A=window.__FLOW2_VALLEY5_ROCK__;if(!A||typeof A.whenReady!="function"||typeof A.footprints!="function")return null;try{await Promise.race([A.whenReady(),new Promise(r=>setTimeout(r,6e3))]);const f=A.footprints();return f&&f.length>=4?f:null}catch{return null}}async function plant(ground2,stale){const S=slicer(),t0=performance.now(),rocks=ground2.rocks||null,RC=6,rockGrid=new Map;if(rocks)for(let q=0;q<rocks.length;q+=4){const r=rocks[q+2],x0=Math.floor((rocks[q]-r)/RC),x1=Math.floor((rocks[q]+r)/RC),z0=Math.floor((rocks[q+1]-r)/RC),z1=Math.floor((rocks[q+1]+r)/RC);for(let a=x0;a<=x1;a++)for(let b=z0;b<=z1;b++){const key=a*100003+b;let l=rockGrid.get(key);l||rockGrid.set(key,l=[]),l.push(q)}}const inRock=(x,z,pad,y,allow)=>{if(!rocks)return!1;const l=rockGrid.get(Math.floor(x/RC)*100003+Math.floor(z/RC));if(!l)return!1;for(const q of l){if(y!==void 0&&rocks[q+3]<y+allow)continue;const dx=x-rocks[q],dz=z-rocks[q+1],r=rocks[q+2]*.92+pad;if(dx*dx+dz*dz<r*r)return!0}return!1},{ctx,result,rules}=ground2,{rows,cols,P,N,cen,half,latJ}=ctx,M=result.M,R=result.R,rand=rng(20261115),qp=qStart.plant,reedAmt=cl(T.reeds,0,2,1)*qp.reeds,bedAmt=cl(T.reedBeds,0,2,1),fernAmt=cl(T.ferns,0,2,1)*qp.ferns,shrubAmt=cl(T.shrubs,0,2,1)*qp.shrubs*(SHRUB_MODE==="none"?0:1),hangAmt=cl(T.hangers,0,2,1)*qp.hangers,sets={far:{f:[],b:[],row:new Uint32Array(rows+1)},near:{f:[],b:[],row:new Uint32Array(rows+1)},shrub:{f:[],b:[],row:new Uint32Array(rows+1)}},put=(set,x,y,z,rank,b0,b1,b2,b3,c0,c1,c2,c3)=>{set.f.push(x,y,z,rank),set.b.push(b0,b1,b2,b3,c0,c1,c2,c3)},B=v=>Math.max(0,Math.min(255,Math.round(v*255))),kb=(kind,variant)=>kind*32+Math.min(31,Math.floor(variant*32)),X=(o,n)=>P[(o+n)*4],Y=(o,n)=>P[(o+n)*4+1],Z=(o,n)=>P[(o+n)*4+2],g=[0,0,0,0,1,0],at=(k,fi,fj)=>{const i0=Math.max(0,Math.min(rows-2,Math.floor(fi))),j0=Math.max(0,Math.min(cols-2,Math.floor(fj))),a=Math.min(1,Math.max(0,fi-i0)),b=Math.min(1,Math.max(0,fj-j0)),n00=(k*rows*cols+i0*cols+j0)*4,n01=n00+4,n10=n00+cols*4,n11=n10+4;for(let c=0;c<3;c++)g[c]=(P[n00+c]*(1-b)+P[n01+c]*b)*(1-a)+(P[n10+c]*(1-b)+P[n11+c]*b)*a,g[3+c]=(N[n00+c]*(1-b)+N[n01+c]*b)*(1-a)+(N[n10+c]*(1-b)+N[n11+c]*b)*a;const l=Math.hypot(g[3],g[4],g[5])||1;return g[3]/=l,g[4]/=l,g[5]/=l,g},corridorOK=(i,x,z,h)=>{const ex=cen[i*2],ez=cen[i*2+1],d=Math.hypot(x-ex,z-ez);return h<=1.2?d>5.5:d>10};let nReed=0,nFern=0,nShrub=0,nHang=0;for(let i=0;i<rows-1;i++){if(sets.far.row[i]=sets.far.f.length/4,sets.near.row[i]=sets.near.f.length/4,sets.shrub.row[i]=sets.shrub.f.length/4,i<8||i>=LAST)continue;const ends=smooth(8,20,i)*(1-smooth(LAST-20,LAST,i));for(let k=0;k<2;k++){const o=k*rows*cols,m=M[k],r=R[k];let jw=-1;for(let j=0;j<9;j++){const ya=Y(o,i*cols+j),yb=Y(o,i*cols+j+1);if(ya<0&&yb>=0){jw=j+(0-ya)/(yb-ya);break}}if(jw>=0&&reedAmt>.001){const j4=Math.min(cols-1,Math.ceil(jw)+3),low=1-smooth(1.8,3.6,Y(o,i*cols+j4)),gentle=smooth(.45,.8,N[(o+i*cols+j4)*4+1]),want=smooth(.53-.14*bedAmt,.67-.14*bedAmt,vnoise(i*.043+k*17.3,2.2)*.62+vnoise(i*.16+k*5.1,7.7)*.38+(low*.5+gentle*.5-.5)*.42+.08*(1-smooth(60,110,i)))*ends*(1.1+.9*low)*reedAmt;let nc=Math.floor(want);rand()<want-nc&&nc++;const mix=vnoise(i*.031+k*9.1,4.4);let jl=-1;for(let j=Math.floor(jw);j<Math.min(cols-2,Math.floor(jw)+6);j++){const ya=Y(o,i*cols+j),yb=Y(o,i*cols+j+1);if(ya<1&&yb>=1){jl=j+(1-ya)/(yb-ya);break}}for(let c=0;c<nc;c++){const lip=jl>0&&rand()<.42,fi=i+rand(),fj=lip?jl+rand()*.9:jw-.45+rand()*.6,p=at(k,fi,fj);if(p[1]<-.6||p[1]>1.8)continue;const cx=p[0],cy=p[1],cz=p[2];if(!corridorOK(i,cx,cz,3)||inRock(cx,cz,.1,cy,.6))continue;const pick=rand(),kind=mix<.52?pick<.78?K.REED:pick<.9?K.RUSH:K.SEDGE:pick<.45?K.RUSH:pick<.85?K.SEDGE:K.REED,out=Math.atan2(cz-cen[i*2+1],cx-cen[i*2]),sizeC=.55+.45*rand(),rank0=rand(),ax=-Math.sin(out),az=Math.cos(out),ell=(rr,aa)=>[Math.cos(aa)*rr*.62,Math.sin(aa)*rr*1.5],mass=(hMax,rad,sub)=>put(sets.far,cx,cy-.06,cz,rank0*.3,kb(K.MASS,rand()),rand()*255,B(hMax/3.4),rand()*255,B(Math.min(1,rad/1.6)),sub*64+32,B(.5+.5*Math.cos(out)),B(.5+.5*Math.sin(out)));if(kind===K.REED){const rad=.4+.7*sizeC;if(O15_VEG)put(sets.far,cx,cy-.08,cz,Math.min(.999,rank0*.6+rand()*.4),kb(K.REED,rand()),rand()*255,B(sizeC*(.84+.22*rand())),rand()*255,B(Math.min(1,rad/1.4)),rand()*255,B(.5+.5*Math.cos(out)),B(.5+.5*Math.sin(out)));else{const n=Math.round((18+24*sizeC)*(.8+.4*rand()));mass((1.9+1.5*sizeC)*cl(T.reedHeight,.3,2.5,1),rad,0);for(let q=0;q<n;q++){const rr=rad*Math.sqrt(rand()),aa=rand()*6.283,e=ell(rr,aa),x=cx+e[0]*Math.cos(out)+e[1]*ax,z=cz+e[0]*Math.sin(out)+e[1]*az,h=(.55+.45*(1-rr/rad))*(.7+.3*rand())*sizeC,plume=rand()<.42?1:0;put(sets.far,x,cy-.05*rand(),z,Math.min(.999,rank0*.35+rand()*.65),kb(K.REED,plume?.66+.3*rand():.2*rand()),rand()*255,B(h),rand()*255,rand()*255,rand()*255,B(.5+.5*Math.cos(out)),B(.5+.5*Math.sin(out)));const nl=rand()<.7?1:2;for(let l=0;l<nl;l++)put(sets.far,x,cy+(.25+.5*rand())*h*2.2,z,Math.min(.999,rank0*.35+rand()*.65),kb(K.REEDLEAF,rand()),rand()*255,B(.4+.6*rand()),rand()*255,rand()*255,rand()*255,B(.5+.5*Math.cos(out)),B(.5+.5*Math.sin(out)))}}nReed++}else if(kind===K.RUSH){const rad=.14+.22*sizeC;if(O15_VEG)put(sets.far,cx,cy-.04,cz,rank0,kb(K.RUSH,rand()),rand()*255,B(sizeC),rand()*255,B(Math.min(1,rad*2.4/1.4)),rand()*255,B(.5+.5*Math.cos(out)),B(.5+.5*Math.sin(out)));else{const n=Math.round(22+30*sizeC);mass(1.15*sizeC,rad*1.6,1);for(let q=0;q<n;q++){const rr=rad*Math.sqrt(rand()),aa=rand()*6.283;put(sets.far,cx+Math.cos(aa)*rr,cy-.04,cz+Math.sin(aa)*rr,Math.min(.999,rank0*.35+rand()*.65),kb(K.RUSH,rand()),aa/6.283*255,B((.6+.4*rand())*sizeC),rand()*255,B(rr/rad),rand()*255,B(.5+.5*Math.cos(out)),B(.5+.5*Math.sin(out)))}}nReed++}else{const rad=.08+.12*sizeC;if(O15_VEG)put(sets.far,cx,cy-.03,cz,rank0,kb(K.SEDGE,rand()),rand()*255,B(sizeC),rand()*255,B(Math.min(1,rad*4.2/1.4)),rand()*255,B(.5+.5*Math.cos(out)),B(.5+.5*Math.sin(out)));else{const n=Math.round(16+22*sizeC);mass(.85*sizeC,rad*4.5,2);for(let q=0;q<n;q++){const rr=rad*Math.sqrt(rand()),aa=rand()*6.283;put(sets.far,cx+Math.cos(aa)*rr,cy-.03,cz+Math.sin(aa)*rr,Math.min(.999,rank0*.35+rand()*.65),kb(K.SEDGE,rand()),aa/6.283*255,B((.55+.45*rand())*sizeC),rand()*255,rand()*255,rand()*255,B(.5+.5*Math.cos(out)),B(.5+.5*Math.sin(out)))}}nReed++}}}if(jw>=0&&fernAmt>.001){const want=(.35+.5*vnoise(i*.09+k*3.3,1.7))*fernAmt*ends*1.7;let nr=Math.floor(want);rand()<want-nr&&nr++;for(let q=0;q<nr;q++){const p=at(k,i+rand(),jw+.3+rand()*1.6);if(p[1]<.35||p[1]>1.6)continue;const cx=p[0],cy=p[1],cz=p[2];if(!corridorOK(i,cx,cz,1)||inRock(cx,cz,.05,cy,.35))continue;const out=Math.atan2(cz-cen[i*2+1],cx-cen[i*2])+Math.PI,fern=rand()<.7,nf=fern?5+Math.floor(rand()*4):3+Math.floor(rand()*3),sz=.5+.45*rand(),rank=rand(),lv=fern?0:rand()<.5?.6:.2;if(O15_VEG)put(sets.near,cx,cy-.03,cz,rank,kb(fern?K.FERN:K.LEAF,fern?rand()*.85:lv+rand()*.2),(out/6.283%1+1)%1*255,B(sz),rand()*255,B(.7+.3*rand()),rand()*255,B(.5+.5*Math.cos(out)),B(.5+.5*Math.sin(out)));else for(let f=0;f<nf;f++){const yaw=out+(rand()-.5)*2.2;put(sets.near,cx,cy-.02,cz,rank,kb(fern?K.FERN:K.LEAF,fern?rand()*.85:lv+rand()*.2),(yaw/6.283%1+1)%1*255,B(sz*(.75+.25*rand())),rand()*255,B(.7+.3*rand()),rand()*255,B(.5+.5*Math.cos(out)),B(.5+.5*Math.sin(out)))}nFern++}}if(jw>=0&&fernAmt>.001&&rand()<.22*fernAmt*ends*(.4+.6*vnoise(i*.05+k*7.1,5.5))){let jl=-1;for(let j=Math.floor(jw);j<Math.min(cols-2,Math.floor(jw)+6);j++){const ya=Y(o,i*cols+j),yb=Y(o,i*cols+j+1);if(ya<1.1&&yb>=1.1){jl=j+(1.1-ya)/(yb-ya);break}}if(jl>0){const p=at(k,i+rand(),jl+.3+rand()*1.2);if(p[1]>1&&p[1]<2.6&&p[4]>.5&&corridorOK(i,p[0],p[2],1)&&!inRock(p[0],p[2],.2)){const cx=p[0],cy=p[1],cz=p[2],nl=3+Math.floor(rand()*4),turn=rand()*6.283,sz=.6+.4*rand(),rank=rand();if(O15_VEG)put(sets.near,cx,cy-.03,cz,rank,kb(K.LEAF,.6+rand()*.2),rand()*255,B(sz),rand()*255,B(.55+.35*rand()),rand()*255,B(.5),B(.5));else for(let f=0;f<nl;f++){const yaw=turn+f/nl*6.283+(rand()-.5)*.6;put(sets.near,cx,cy-.02,cz,rank,kb(K.LEAF,.6+rand()*.2),(yaw/6.283%1+1)%1*255,B(sz*(.8+.2*rand())),rand()*255,B(.3+.4*rand()),rand()*255,B(.5),B(.5))}nFern++}}}for(let j=2;j<40;j++){const n=i*cols+j,y=Y(o,n),ny=N[(o+n)*4+1];if(y<1.2||latJ[j]>70)continue;const mm=m[n];let rise=0;for(let q=1;q<=3&&j+q<cols;q++)rise=Math.max(rise,Y(o,n+q)-y);const foot=smooth(.55,.8,ny)*smooth(1.2,4.5,rise)*smooth(.15,.5,mm+(y<6?.25:0)),dampLow=smooth(.55,.8,ny)*(1-smooth(1.6,3.2,y))*smooth(.1,.4,mm),cellA=Math.max(.2,(latJ[Math.min(cols-1,j+1)]-latJ[Math.max(0,j-1)])*.5)*3.1,patchF=smooth(.38,.62,vnoise(X(o,n)*.07+3.3,Z(o,n)*.07+9.1)*.7+vnoise(X(o,n)*.21,Z(o,n)*.21+4.4)*.3);if(fernAmt>.001){const want=cellA*(foot*.4+dampLow*.1)*patchF*fernAmt*ends;let nr=Math.floor(want);rand()<want-nr&&nr++;for(let q=0;q<nr;q++){const p=at(k,i+rand()-.5,j+rand()-.5);if(p[1]<1.25||p[4]<.55)continue;const cx=p[0],cy=p[1],cz=p[2];if(!corridorOK(i,cx,cz,1)||inRock(cx,cz,.1))continue;const fern=(foot>dampLow?.75:.35)>rand(),sz=(.65+.35*rand())*(fern?1.45:1.2),rank=rand(),nf=fern?6+Math.floor(rand()*5):4+Math.floor(rand()*4),turn=rand()*6.283,dry=rand()<cl(T.dry,0,1,.3)*.5?1:0;if(O15_VEG)put(sets.near,cx,cy-.04,cz,rank,kb(fern?K.FERN:K.LEAF,dry?.9+.09*rand():rand()*.85),rand()*255,B(Math.min(1,sz/1.45)),rand()*255,B(Math.min(1,sz/1.45)),rand()*255,B(p[3]*.5+.5),B(p[5]*.5+.5));else for(let f=0;f<nf;f++){const yaw=turn+f/nf*6.283+(rand()-.5)*.7;put(sets.near,cx,cy-.03,cz,rank,kb(fern?K.FERN:K.LEAF,dry?.9+.09*rand():rand()*.85),(yaw/6.283%1+1)%1*255,B(sz*(.75+.25*rand())),rand()*255,rand()*255,rand()*255,B(p[3]*.5+.5),B(p[5]*.5+.5))}nFern++}}if(shrubAmt>.001&&foot>.35&&rand()<.05*foot*shrubAmt*ends){const p=at(k,i+rand()-.5,j+rand()*.8-.4);p[1]>1.4&&p[4]>SHRUB_UP[0]&&plantShrub(p,i,rand,.85+.45*rand())}if(shrubAmt>.001&&!(j&1)&&!(i&1)){const wide=Math.min(m[n],m[Math.max(0,n-2)],m[Math.min(rows*cols-1,n+2)],m[Math.min(rows*cols-1,n+2*cols)]),toe=(1-smooth(70,110,i)+smooth(500,540,i))*smooth(.6,.85,ny)*(1-smooth(14,22,y)),thicket=smooth(.55,.75,vnoise(X(o,n)*.045+1.7,Z(o,n)*.045+5.2)*.7+vnoise(X(o,n)*.15+8.8,Z(o,n)*.15)*.3),p0=(smooth(.45,.8,wide)*.28+toe*.5)*thicket*shrubAmt*ends*4;if(rand()<p0){const p=at(k,i+rand()*1.6-.8,j+rand()*1.6-.8);if(p[1]<1.4||p[4]<SHRUB_UP[1])continue;plantShrub(p,i,rand,toe>.3?1.15:1)}}}if(OLD_SHRUBS&&shrubAmt>.001&&rules&&!(i%3))for(let j=6;j<64;j+=2){const n=i*cols+j,y=Y(o,n),up=N[(o+n)*4+1];if(y<3.5||y>90||up<.4||latJ[j]>120)continue;const x=X(o,n),z=Z(o,n);rules.base(x,z);const turf=rules.wallF(x,y,z,up);if(turf<.5)continue;const thicket=smooth(.5,.72,vnoise(x*.03+7.7,z*.03+1.3)*.7+vnoise(x*.11,z*.11+3.9)*.3),pr=Math.max(.5,(latJ[Math.min(cols-1,j+1)]-latJ[Math.max(0,j-1)])*.5)*3.1*6/38*thicket*(1-smooth(25,85,y))*shrubAmt*ends*smooth(.55,.8,turf);if(rand()<pr){const p=at(k,i+rand()*2-1,j+rand()*2-1);p[4]>.5&&p[1]>3&&plantShrub(p,i,rand,1.25+.5*rand()*(1-smooth(20,60,y)))}}for(let j=4;j<60;j++){const n=i*cols+j,rv=r[n];if(rv<.45)continue;const y=Y(o,n),high=1-smooth(18,70,y);if(OLD_SHRUBS&&shrubAmt>.001&&rand()<.03*rv*high*shrubAmt*ends){const p=at(k,i+rand()-.5,j+rand()-.5);p[4]>.55&&plantShrub(p,i,rand,.8+.3*rand())}if(hangAmt>.001&&rand()<.09*rv*(.25+.75*high)*hangAmt*ends){const p=at(k,i+rand()-.5,j+rand()*.6-.3);if(p[1]<3)continue;const cx=p[0],cy=p[1],cz=p[2],out=Math.atan2(cz-cen[i*2+1],cx-cen[i*2])+Math.PI,nb=6+Math.floor(rand()*10),sz=(.5+.5*rand())*(.6+.4*high),rank=rand();if(O15_VEG){const copies=sz>.65?2:1,hx=-Math.sin(out),hz=Math.cos(out);for(let q=0;q<copies;q++){const off=copies>1?q?.22:-.22:0;put(sets.near,cx+hx*off,cy-.02,cz+hz*off,rank,kb(K.HANG,rand()),(out/6.283%1+1)%1*255,B(sz*(.85+.2*rand())),rand()*255,B(.55+.4*rand()),rand()*255,B(.5+.5*Math.cos(out)),B(.5+.5*Math.sin(out)))}if(fernAmt>.001&&rand()<.35){const fs2=.28+.25*rand();put(sets.near,cx,cy-.02,cz,rank,kb(K.FERN,rand()*.85),(out/6.283%1+1)%1*255,B(fs2),rand()*255,B(.7+.3*rand()),rand()*255,B(.5+.5*Math.cos(out)),B(.5+.5*Math.sin(out)))}}else{put(sets.far,cx,cy-.02,cz,rank*.3,kb(K.MASS,rand()),rand()*255,B(.9*sz/3.4),rand()*255,B(.45/1.6),224,B(.5+.5*Math.cos(out)),B(.5+.5*Math.sin(out)));for(let q=0;q<nb;q++)put(sets.near,cx+(rand()-.5)*.5,cy-.02,cz+(rand()-.5)*.5,rank,kb(K.HANG,rand()),((out+(rand()-.5)*1.4)/6.283%1+1)%1*255,B(sz*(.6+.4*rand())),rand()*255,rand()*255,rand()*255,B(.5+.5*Math.cos(out)),B(.5+.5*Math.sin(out)));if(fernAmt>.001&&rand()<.35){const nf=3+Math.floor(rand()*3),fs2=.25+.25*rand();for(let f=0;f<nf;f++){const yaw=out+(rand()-.5)*2;put(sets.near,cx+(rand()-.5)*.3,cy-.02,cz+(rand()-.5)*.3,rank,kb(K.FERN,rand()*.85),(yaw/6.283%1+1)%1*255,B(fs2*(.8+.2*rand())),rand()*255,B(.8+.2*rand()),rand()*255,B(.5+.5*Math.cos(out)),B(.5+.5*Math.sin(out)))}}}nHang++}}}if(!(i&7)&&(await S.rest(),stale()))return null}for(const s of Object.values(sets))for(let i=rows-1;i<=rows;i++)s.row[i]=s.f.length/4;let nStone=0;if(rocks&&fernAmt+reedAmt>.001){const extra={far:new Map,near:new Map},add=(set,row,args)=>{const m=extra[set];let l=m.get(row);l||m.set(row,l=[]),l.push(args)},CG=24,cgrid=new Map;for(let ii=0;ii<rows;ii++){const key=Math.floor(cen[ii*2]/CG)*100003+Math.floor(cen[ii*2+1]/CG);let l=cgrid.get(key);l||cgrid.set(key,l=[]),l.push(ii)}for(let q=0;q<rocks.length;q+=4){const x=rocks[q],z=rocks[q+1],r=rocks[q+2];if(rocks[q+3]>9||r<.35||r>6)continue;let best=1e18,bi=-1;const gx0=Math.floor(x/CG),gz0=Math.floor(z/CG);for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++){const l=cgrid.get((gx0+a)*100003+gz0+b);if(l)for(const ii of l){const e=(cen[ii*2]-x)**2+(cen[ii*2+1]-z)**2;e<best&&(best=e,bi=ii)}}if(bi<12||bi>=LAST)continue;const ends=smooth(12,24,bi)*(1-smooth(LAST-20,LAST,bi)),want=(1.2+r*1.6)*ends*(.45+.55*vnoise(x*.05+3.1,z*.05+7.3))*Math.min(1.5,(fernAmt+reedAmt)*.5);let n=Math.floor(want);rand()<want-n&&n++;for(let t=0;t<n;t++){const a=rand()*6.283,rr=r*(.95+.35*rand()),px=x+Math.cos(a)*rr,pz=z+Math.sin(a)*rr;if(inRock(px,pz,-.05))continue;const tx=cen[Math.min(rows-1,bi+1)*2]-cen[Math.max(0,bi-1)*2],tz=cen[Math.min(rows-1,bi+1)*2+1]-cen[Math.max(0,bi-1)*2+1],tl=Math.hypot(tx,tz)||1,fi=Math.max(0,Math.min(rows-1.001,bi+((px-cen[bi*2])*tx+(pz-cen[bi*2+1])*tz)/tl/ctx.step));let gp=null,gd=1e9;for(let k=0;k<2;k++){const o=k*rows*cols,d0=Math.hypot(X(o,bi*cols)-cen[bi*2],Z(o,bi*cols)-cen[bi*2+1]),dl=Math.hypot(px-cen[bi*2],pz-cen[bi*2+1])-d0;if(dl<-1.5)continue;const fj=Math.min(cols-2,84*Math.pow(Math.max(0,dl)/250,1/1.62)),p=at(k,fi,fj),e=Math.hypot(p[0]-px,p[2]-pz);e<gd&&(gd=e,gp=[p[0],p[1],p[2],p[3],p[4],p[5]])}if(!gp||gd>4||gp[1]<-.4||gp[1]>9)continue;const gy=gp[1],out=Math.atan2(pz-z,px-x),sh=gy>1.6&&rand()<.35,rank=rand();if(corridorOK(bi,px,pz,1)){if(sh&&fernAmt>.001){const nf=5+Math.floor(rand()*4),sz=.45+.4*rand();if(O15_VEG)add("near",bi,[px,gy-.03,pz,rank,kb(K.FERN,rand()*.85),(out/6.283%1+1)%1*255,B(sz),rand()*255,B(.5+.4*rand()),rand()*255,B(gp[3]*.5+.5),B(gp[5]*.5+.5)]);else for(let f=0;f<nf;f++){const yaw=out+(rand()-.5)*2.4;add("near",bi,[px,gy-.03,pz,rank,kb(K.FERN,rand()*.85),(yaw/6.283%1+1)%1*255,B(sz*(.75+.25*rand())),rand()*255,B(.45+.4*rand()),rand()*255,B(gp[3]*.5+.5),B(gp[5]*.5+.5)])}}else if(reedAmt>.001){const nb=12+Math.floor(rand()*14),sz=.5+.45*rand(),rad=.08+.1*sz;if(O15_VEG)add("far",bi,[px,gy-.03,pz,rank,kb(K.SEDGE,rand()),rand()*255,B(sz),rand()*255,B(.45+.35*rand()),rand()*255,B(.5),B(.5)]);else{for(let b=0;b<nb;b++){const rb=rad*Math.sqrt(rand()),ab=rand()*6.283;add("far",bi,[px+Math.cos(ab)*rb,gy-.03,pz+Math.sin(ab)*rb,Math.min(.999,rank*.35+rand()*.65),kb(K.SEDGE,rand()),ab/6.283*255,B((.55+.45*rand())*sz),rand()*255,rand()*255,rand()*255,B(.5),B(.5)])}add("far",bi,[px,gy-.05,pz,rank*.3,kb(K.MASS,rand()),rand()*255,B(.8*sz/3.4),rand()*255,B(Math.min(1,rad*4.5/1.6)),160,B(.5),B(.5)])}}nStone++}}if(!(q&63)&&(await S.rest(),stale()))return null}for(const name of["far","near"]){const m=extra[name];if(!m.size)continue;const set=sets[name],f=set.f,b=set.b,nf=[],nb=[],row=new Uint32Array(rows+1);for(let i=0;i<rows-1;i++){row[i]=nf.length/4;const a0=set.row[i],a1=set.row[i+1];for(let n=a0;n<a1;n++){nf.push(f[n*4],f[n*4+1],f[n*4+2],f[n*4+3]);for(let c=0;c<8;c++)nb.push(b[n*8+c])}const l=m.get(i);if(l)for(const v of l)nf.push(v[0],v[1],v[2],v[3]),nb.push(v[4],v[5],v[6],v[7],v[8],v[9],v[10],v[11]);i%48||await S.rest()}for(let i=rows-1;i<=rows;i++)row[i]=nf.length/4;if(set.f=nf,set.b=nb,set.row=row,await S.rest(),stale())return null}}function plantShrub(p,i,rand2,scale){const gx=p[0],gy=p[1],gz=p[2];if(!corridorOK(i,gx,gz,3)||inRock(gx,gz,.8))return;const willow=rand2()<.4,size=(1.1+1.1*rand2())*scale*(willow?.85:1),nb=4+Math.floor(rand2()*5),seed=rand2(),turn=rand2()*6.283,rank=rand2();for(let q=0;q<nb;q++){const a=turn+q/nb*6.283+rand2()*.8,rr=q===0?0:size*(.35+.4*rand2())*(willow?1.3:1),br=size*(q===0?.62:.38+.22*rand2()),hy0=(q===0?.55:.3+.35*rand2())*size*(willow?.8:1),hy=OLD_SHRUBS?hy0:(q===0?.46*size:br*.55)*(willow?.85:1);put(sets.shrub,gx+Math.cos(a)*rr,gy+hy,gz+Math.sin(a)*rr,rank,(willow?128:0)+Math.floor(rand2()*127),rand2()*255,B(br/2.2),rand2()*255,B(willow?.55+.2*rand2():.7+.3*rand2()),B(seed*.6+rand2()*.4),B(Math.min(1,hy/3)),B(seed))}nShrub++}const pack=s=>({n:s.f.length/4,f:Float32Array.from(s.f),b:Uint8Array.from(s.b),row:s.row});return{far:pack(sets.far),near:pack(sets.near),shrub:pack(sets.shrub),counts:{reedClumps:nReed,fernRosettes:nFern,shrubs:nShrub,hangers:nHang,aroundStones:nStone,rocksSeen:rocks?rocks.length/4:0},ms:Math.round(performance.now()-t0),slice:+S.worst.toFixed(1)}}const UP={uPlA:{value:[0,0,1,1]},uPlAmt:{value:[1,1,1,1]},uPlSize:{value:[1,1,1,1]},uPlKind:{value:0},uPlQ:{value:[1,1,1,1]},uPlC:{value:new Float32Array(30)}},COLOUR_KEYS=["reedColour","plumeColour","rushColour","sedgeColour","fernColour","leafColour","shrubColour","willowColour",null,"seedColour"],VERT_PARS=`
      attribute vec4 aA;attribute vec4 aB;attribute vec4 aC;
      uniform vec4 uGrassA,uGrassC,uGrassLod,uGrassWind;
      uniform vec4 uPlA,uPlAmt,uPlSize,uPlQ;uniform float uPlKind;uniform vec3 uPlC[10];
      varying vec3 vPlCol;varying float vPlT;varying float vPlRough;varying vec3 vAlpWorld;varying vec3 vPlLoc;varying float vPlLeaf;
      vec3 plPos;
      float plHash(vec3 p){uvec3 q=uvec3(ivec3(floor(p))+ivec3(40000));uint n=q.x*1597334677u^q.y*3812015801u^q.z*2798796415u;n=(n^(n>>15u))*2246822519u;n^=n>>13u;return float(n>>8u)*(1./16777216.);}
      float plNoise(vec3 p){vec3 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);
        return mix(mix(mix(plHash(i),plHash(i+vec3(1,0,0)),u.x),mix(plHash(i+vec3(0,1,0)),plHash(i+vec3(1,1,0)),u.x),u.y),mix(mix(plHash(i+vec3(0,0,1)),plHash(i+vec3(1,0,1)),u.x),mix(plHash(i+vec3(0,1,1)),plHash(i+vec3(1,1,1)),u.x),u.y),u.z);}
      /* the grass's wind: slow travelling gusts over the whole valley (the same field, so reeds and grass bow together) */
      float plGust(vec3 root){vec2 wd=uGrassWind.xy;float tm=uGrassA.y*uGrassWind.z;
        float g=plNoise(vec3(root.xz*.042-wd*tm*.042,.5))*.62+plNoise(vec3(root.xz*.115-wd*tm*.144+vec2(7.3,2.1),1.5))*.38;return smoothstep(.28,.82,g);}`,LEAF=`
      vec3 pRoot=aA.xyz;float pT=position.y,pX=position.x;
      float pKb=aB.x*255.+.5,pK=floor(pKb/32.),pV=mod(floor(pKb),32.)/31.;
      vec3 pTo=cameraPosition-pRoot;float pD=length(pTo);
      if(pK>6.5){
        /* a whole clump seen from afar: one ribbon facing the lens with a ragged top, its stems' mass (rises in from 12 m out as the
           single stems thin out; nothing thinner than a pixel ever stands alone) */
        float sub=floor(aC.y*4.),H=aB.z*3.4,W=(.25+1.35*aC.x)*2.1;
        float reachM=(sub>2.5?150.:240.)*uPlQ.y,amtM=sub>2.5?uPlAmt.w:uPlAmt.x;
        float mk=smoothstep(38.,62.,pD)*(1.-smoothstep(reachM*.72,reachM,pD))*amtM*uPlA.x*uPlA.y*step(fract(aB.w*7.31+aB.y*3.17),.72);
        /* a tuft's outline: five leaning spikes of their own heights over deep notches */
        float col=floor(pT*10.+.5),odd=mod(col,2.),tooth=plHash(vec3(col,aB.y*255.,aB.w*255.+sub)),lean=(plHash(vec3(col+17.,aB.y*255.,3.))-.5);
        float top=mix(.42,.6,tooth)+.08*odd;
        top*=1.-pow(abs(pT-.5)*2.,2.)*.55;
        vec2 s2=normalize(vec2(-pTo.z,pTo.x)+vec2(1e-5,0.));
        float up=(pX+.5)*top*H*mk;
        float pG=plGust(pRoot);vec2 wb=uGrassWind.xy*(.04+.3*pG)*uGrassA.z*uPlA.z;
        vec3 side=vec3(s2.x,0.,s2.y)*((pT-.5)*W*.6+lean*.12*W*(pX+.5));
        if(sub>2.5){vec2 o2=vec2(aC.z,aC.w)*2.-1.;plPos=pRoot+side+vec3(o2.x,0.,o2.y)*.25*(pX+.5)*mk-vec3(0.,up*.9,0.);}
        else plPos=pRoot+side+vec3(0.,up,0.)+vec3(wb.x,0.,wb.y)*up*(pX+.5)*.6;
        plPos=mix(pRoot,plPos,step(.001,mk));
        objectNormal=normalize(vec3(-s2.y,0.,s2.x)*.0+normalize(pTo)*.55+vec3(0.,.8,0.));
        vec3 base=sub<.5?uPlC[0]:sub<1.5?uPlC[2]:uPlC[3];
        vec3 c=mix(base*.34,base*.72,smoothstep(0.,1.,pX+.5));
        vPlCol=c*(.85+.3*aB.w)*vec3(.9,.94,.94);vPlT=.35;vPlRough=.9;vPlLoc=vec3(0.);vPlLeaf=0.;
      }else{
      float pYaw=aB.y*6.2831853,pSz=aB.z,pC=aB.w,pR1=aC.x,pR2=aC.y;vec2 pOut=vec2(aC.z,aC.w)*2.-1.;
      /* per kind: length, width, angle from upright at the root and at the tip, world-fixed (1) or facing the lens (0), reach */
      float L=1.,Wd=.02,a0=.1,a1=.3,fixd=0.,reach=240.,amt=uPlAmt.x,drop=0.,trans=.6,rough=.9;
      vec3 cRoot=uPlC[0]*.5,cTip=uPlC[0];
      float dryK=step(1.-uPlA.w*.6,fract(pC*7.13+pR1*3.7));
      if(pK<.5){            /* reed stem; variant > .7: a plume at its top */
        L=mix(1.7,3.4,pSz)*uPlSize.x;Wd=.018*(.8+.4*pR2);a0=.03+.1*pR1;a1=a0+.12+.1*pR1;cRoot=uPlC[0]*.55;cTip=uPlC[0]*1.12;trans=.5;
      }else if(pK<1.5){     /* reed leaf, rooted up the stem, arching off it */
        L=mix(.35,.8,pSz)*uPlSize.x;Wd=.021*(.8+.4*pR2);a0=.6+.5*pR1;a1=a0+1.1+.9*pR2;cRoot=uPlC[0]*.8;cTip=uPlC[0]*1.05;trans=.7;
      }else if(pK<2.5){     /* rush: dark, straight, pointed */
        L=mix(.5,1.15,pSz)*mix(.9,1.1,pR1);Wd=.008*(.8+.4*pR2);a0=.05+.25*pR2*pR2;a1=a0+.08;cRoot=uPlC[2]*.6;cTip=mix(uPlC[2]*1.1,uPlC[1],.35);trans=.35;
      }else if(pK<3.5){     /* sedge fountain blade */
        L=mix(.35,1.,pSz);Wd=.011*(.8+.4*pR2);a0=.15+.5*pR1;a1=a0+1.3+1.2*pR2;cRoot=uPlC[3]*.55;cTip=uPlC[3]*1.1;trans=.75;
      }else if(pK<4.5){     /* fern frond: world-fixed, arching from the crown, pinnae as a zigzag edge */
        L=mix(.35,1.05,pSz)*uPlSize.y;Wd=mix(.1,.22,pSz)*uPlSize.y;a0=.35+.5*pR1;a1=a0+.9+.9*pR2;fixd=1.;reach=78.;amt=uPlAmt.y;cRoot=uPlC[4]*.5;cTip=uPlC[4]*mix(.9,1.25,pV);trans=.55;rough=.82;
      }else if(pK<5.5){     /* broad leaf: a short stalk, an oval blade lying out from the crown */
        L=mix(.18,.55,pSz)*uPlSize.y;Wd=mix(.08,.24,pSz)*uPlSize.y;a0=.45+.5*pR1;a1=a0+.7+.6*pR2;fixd=1.;reach=70.;amt=uPlAmt.y;cRoot=uPlC[5]*.7;cTip=uPlC[5]*mix(.9,1.15,pV);trans=.3;rough=.62;
        if(pV>.58&&pV<.9){L*=1.5;Wd*=2.;a0=.25+.3*pR1;a1=a0+1.1+.4*pR2;cTip*=.9;}
      }else{                /* hanging grass on a ledge: out over the edge, then down */
        L=mix(.35,1.3,pSz);Wd=.01*(.8+.4*pR2);a0=1.+.6*pR1;a1=a0+1.2+1.1*pR2;reach=150.;amt=uPlAmt.w;cRoot=uPlC[3]*.45;cTip=mix(uPlC[3],uPlC[1],.25)*.95;trans=.6;
      }
      if(pV>.9&&pK>3.5&&pK<5.5)dryK=1.;
      vec3 dryC=uPlC[8]*(.75+.4*pC);
      cTip=mix(cTip,dryC,dryK*.85);cRoot=mix(cRoot,dryC*.6,dryK*.6);
      /* how many are drawn at this distance: all while a leaf is wider than a pixel, then fewer (each a pixel wide) */
      float pWmin=uGrassLod.z*pD,pD0=Wd/max(uGrassLod.z,1e-6);
      reach*=uPlQ.y;
      float pDens=(fixd>.5?1.:clamp(max(pD0/pD,1.-smoothstep(pD0*.35,pD0,pD)),0.,1.))*uPlQ.x;
      float pShow=smoothstep(0.,.3,1.-aA.w/max(pDens,1e-4))*(1.-smoothstep(reach*.72,reach,pD))*amt*uPlA.x*uPlA.y;
      float pOn=step(.001,pShow);
      L*=mix(.35,1.,sqrt(min(pShow,1.)));
      /* the centre line: a circular arc from angle a0 to a1 (from upright), bowed further by the wind */
      float pG=plGust(pRoot),pWnd=uGrassA.z*uPlA.z*mix(1.,.35,fixd);
      vec2 pH=vec2(cos(pYaw),sin(pYaw));
      if(pK>5.5)pH=normalize(pOut+.7*vec2(cos(pYaw),sin(pYaw)));
      float k=a1-a0,th=a0+k*pT;k=abs(k)<1e-3?1e-3:k;
      float hs=(cos(a0)-cos(th))/k,vs=(sin(th)-sin(a0))/k;
      vec2 wb=uGrassWind.xy*(.04+.3*pG)*pWnd;
      vec3 pC0=vec3(pH.x*hs,vs,pH.y*hs)*L+vec3(wb.x,0.,wb.y)*L*pT*pT;
      vec3 pTan=normalize(vec3(pH.x*sin(th),cos(th),pH.y*sin(th))+vec3(wb.x,0.,wb.y)*2.*pT);
      /* width along the leaf */
      float w=Wd*pow(max(1.-pT,0.),.75)*(.6+.4*smoothstep(0.,.12,pT));
      vec3 cAdd=vec3(0.);
      if(pK<.5){
        w=Wd*(1.-.45*pT);
        if(pV>.6){float pl=smoothstep(.74,.85,pT);w=mix(w,Wd*mix(3.,5.2,fract(pC*5.7))*(1.-smoothstep(.86,1.,pT)*.9),pl);th+=pl*(.25+.5*pR1)*(pT-.74);cTip=mix(cTip,uPlC[1]*(.85+.3*pC),pl);cRoot=mix(cRoot,uPlC[1],pl);}
        else w*=1.-smoothstep(.9,1.,pT)*.8;
      }else if(pK<2.5&&pK>1.5){w=Wd*pow(max(1.-pT,0.),.25);}
      else if(pK<4.5&&pK>3.5){
        float env=smoothstep(0.,.3,pT)*pow(max(1.-pT,0.),.65)*1.6;
        float zz=mod(floor(pT*10.+.5),2.);
        float zig=mix(1.,mix(.18,1.,zz),1.-smoothstep(.6,1.6,uGrassLod.z*pD/max(Wd*.12,1e-4)));
        w=Wd*env*zig+.006;
      }else if(pK<5.5&&pK>4.5){
        float st=pV>.58&&pV<.9?.42:.24,bl=clamp((pT-st)/(1.-st),0.,1.);
        w=pT<st?Wd*.05:Wd*pow(sin(3.14159*bl),pV>.58&&pV<.9?.42:.6)+.004;
      }
      /* across: facing the lens for the thin kinds (never thinner than a pixel), along the leaf's own plane for the broad ones */
      vec3 pSide;
      if(fixd>.5){pSide=normalize(vec3(-pH.y,0.,pH.x));}
      else{vec2 s2=normalize(vec2(-pTo.z,pTo.x)+vec2(1e-5,0.));pSide=vec3(s2.x,0.,s2.y);}
      float wt=fixd>.5?w:max(w,pWmin*(1.-.5*pT)*step(.001,w));
      float pCover=fixd>.5?1.:clamp(w/max(pWmin,1e-6),0.,1.);
      plPos=pRoot+(pC0+pSide*pX*wt)*pOn;
      vec3 pN=normalize(cross(pSide,pTan));if(fixd<.5&&dot(pN,pTo)<0.)pN=-pN;
      objectNormal=normalize(mix(pN,vec3(0.,1.,0.),fixd>.5?.25:.55));
      vec3 col=mix(cRoot,cTip,smoothstep(.0,.9,pT))*(.85+.3*pC);
      /* far and thin: the leaf's own colour gives way to its silhouette's (darker, a little greyer) */
      vPlCol=mix(col*vec3(.62,.66,.66),col,mix(.45,1.,pCover));
      vPlT=trans*mix(.4,1.,pT);vPlRough=rough;vPlLoc=vec3(pX,pT,0.);vPlLeaf=fixd;
      }`,SHRUB=`
      vec3 pRoot=aA.xyz;vec3 pTo=cameraPosition-pRoot;float pD=length(pTo);
      float willow=step(.5,aB.x),r=(.2+2.*aB.z)*uPlSize.z,yaw=aB.y*6.2831853,hs=mix(.6,1.,aC.x),seed=aC.y*37.;
      float pShow=(1.-smoothstep(230.*uPlQ.y,320.*uPlQ.y,pD))*uPlAmt.z*uPlA.x*uPlA.y*smoothstep(0.,.25,1.-aA.w/max(clamp(210./pD,0.,1.)*uPlQ.z,1e-4));
      vec3 q=position;
      /* a knobbly crown: three sizes of lumps (the finest only near), its normal taken from the lumpy surface itself */
      float k3=1.-smoothstep(25.,70.,pD);
      vec3 t1=normalize(cross(q,abs(q.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.))),t2=cross(q,t1);
      vec3 q1=normalize(q+t1*.09),q2=normalize(q+t2*.09);
      float l0=plNoise(q*1.9+seed)*.5+plNoise(q*4.3+seed*1.7)*.3+plNoise(q*9.5+seed*.3)*.28*k3;
      float l1=plNoise(q1*1.9+seed)*.5+plNoise(q1*4.3+seed*1.7)*.3+plNoise(q1*9.5+seed*.3)*.28*k3;
      float l2=plNoise(q2*1.9+seed)*.5+plNoise(q2*4.3+seed*1.7)*.3+plNoise(q2*9.5+seed*.3)*.28*k3;
      vec3 sq=vec3(1.,hs,1.);
      vec3 p0=vec3(q.x,max(q.y,-.6),q.z)*sq*(.6+l0*.85),p1=vec3(q1.x,max(q1.y,-.6),q1.z)*sq*(.6+l1*.85),p2=vec3(q2.x,max(q2.y,-.6),q2.z)*sq*(.6+l2*.85);
      vec3 nl=normalize(cross(p1-p0,p2-p0));if(dot(nl,q)<0.)nl=-nl;
      vec3 loc=p0*r*sqrt(min(pShow,1.));
      float cy=cos(yaw),sy=sin(yaw);loc.xz=vec2(loc.x*cy-loc.z*sy,loc.x*sy+loc.z*cy);nl.xz=vec2(nl.x*cy-nl.z*sy,nl.x*sy+nl.z*cy);
      float pG=plGust(pRoot);vec2 wb=uGrassWind.xy*(.02+.06*pG)*uGrassA.z*uPlA.z*max(q.y,0.)*r;
      plPos=pRoot+loc+vec3(wb.x,0.,wb.y);
      vec3 rad=normalize(vec3(q.x,q.y*hs+.1,q.z));rad.xz=vec2(rad.x*cy-rad.z*sy,rad.x*sy+rad.z*cy);
      objectNormal=normalize(mix(nl,rad,${OLD_SHRUBS?".35":".72"}));
      /* darker low down and inside the shrub (its own shade), its colour per shrub: dark green or the willow's grey-green */
      float hv=aC.z*3.+loc.y;
      float ao=mix(.32,1.,smoothstep(-.15,1.3,hv))*mix(.62,1.,smoothstep(-.4,.7,q.y))*mix(.7,1.,smoothstep(.3,.75,l0));
      vec3 c=mix(uPlC[6],uPlC[7],willow)*(.8+.4*aC.w)*(.9+.2*aB.w);
      vPlCol=c*ao;vPlT=.25;vPlRough=willow>.5?.7:.85;vPlLoc=(loc+pRoot*.37)*7.;vPlLeaf=2.;`,BODY=`vec3 objectNormal;
      if(uPlKind<1.5){${LEAF}
      }else{${SHRUB}
      }`,one=(src,a,b)=>{if(src.split(a).length!==2)throw new Error("plants stream: shader anchor not found: "+a.slice(0,40));return src.replace(a,()=>b)},GS_ROW="float gsRow=floor(aA.w),gsRank=aA.w-gsRow;float gsG=gsGrow(gsRow,pRoot,aB.w);gsG=gsG*gsG*(3.-2.*gsG);",bodyGS=()=>`vec3 objectNormal;
      if(uPlKind<1.5){${one(one(one(one(LEAF.split("aA.w").join("gsRank"),"vec3 pRoot=aA.xyz;float pT=position.y,pX=position.x;","vec3 pRoot=aA.xyz;float pT=position.y,pX=position.x;"+GS_ROW),"*step(fract(aB.w*7.31+aB.y*3.17),.72);","*step(fract(aB.w*7.31+aB.y*3.17),.72)*gsG;"),"float pOn=step(.001,pShow);","float pOn=step(.001,pShow)*step(.001,gsG);"),"L*=mix(.35,1.,sqrt(min(pShow,1.)));","L*=mix(.35,1.,sqrt(min(pShow,1.)))*gsG;")}
      }else{${one(one(SHRUB.split("aA.w").join("gsRank"),"vec3 pRoot=aA.xyz;vec3 pTo=cameraPosition-pRoot;float pD=length(pTo);","vec3 pRoot=aA.xyz;vec3 pTo=cameraPosition-pRoot;float pD=length(pTo);"+GS_ROW),`1e-4));
      vec3 q=position;`,`1e-4))*gsG;
      vec3 q=position;`)}
      }`;function makeMeshes(ground2){const{THREE}=ground2.ctx,L=G.lib,haze=L.cap.haze,IB=THREE.InstancedInterleavedBuffer,IA=THREE.InterleavedBufferAttribute,vegLib=O15_VEG?window.__O15_VEG__:null,vegAtlas=vegLib?vegLib.getAtlas(THREE,ground2.ctx.renderer):null,leafShape=vegLib?vegLib.makeCrossCardGeo(3):(()=>{const p=[],ix=[],S=SV_PLANTS?5:10;for(let l=0;l<=S;l++)p.push(-.5,l/S,0,.5,l/S,0);for(let l=0;l<S;l++){const a=l*2;ix.push(a,a+1,a+2,a+1,a+3,a+2)}return{p:new Float32Array(p),ix}})(),shrubShape=(()=>{const g0=new THREE.IcosahedronGeometry(1,2),pos=g0.attributes.position.array,map=new Map,p=[],ix=[];for(let v=0;v<pos.length/3;v++){const x=pos[v*3],y=pos[v*3+1],z=pos[v*3+2],key=Math.round(x*1e4)+","+Math.round(y*1e4)+","+Math.round(z*1e4);let id=map.get(key);id===void 0&&(id=p.length/3,map.set(key,id),p.push(x,y,z)),ix.push(id)}return g0.dispose(),{p:new Float32Array(p),ix}})(),VERT_PARS_VEG=VERT_PARS+`
      attribute vec2 aVegUv;
      varying vec2 vPlUv;varying vec3 vPlRootC;varying vec3 vPlTipC;varying vec3 vPlPlumeC;varying vec2 vPlFlags;`,LEAF_VEG=`
      vec3 pRoot=aA.xyz;float pT=position.y;
      /*GS_PL_ROW*/
      float pKb=aB.x*255.+.5,pK=floor(pKb/32.),pV=mod(floor(pKb),32.)/31.;
      float pYaw=aB.y*6.2831853,pSz=aB.z,pC=aB.w,pR1=aC.x,pR2=aC.y;vec2 pOut=vec2(aC.z,aC.w)*2.-1.;
      vec3 pTo=cameraPosition-pRoot;float pD=length(pTo);
      float H=1.,W=1.,reach=240.,amt=uPlAmt.x,colIdx=0.,isHang=0.,windK=1.,accentK=0.,trans=.55,rough=.88;
      vec3 cRoot=uPlC[0]*.52,cTip=uPlC[0]*1.12;
      if(pK<.5){
        H=mix(1.15,2.15,pSz)*uPlSize.x;W=mix(.62,1.28,max(pR1,.30))*mix(.85,1.10,pSz);reach=250.;amt=uPlAmt.x;colIdx=0.;accentK=step(.58,pV);
        cRoot=uPlC[0]*.38;cTip=uPlC[0]*.92;trans=.50;rough=.90;windK=1.;
      }else if(pK<2.5){
        H=mix(.50,1.05,pSz);W=mix(.42,.88,max(pR1,.28));reach=220.;amt=uPlAmt.x;colIdx=1.;
        cRoot=uPlC[2]*.44;cTip=mix(uPlC[2]*.95,uPlC[1]*.75,.20);trans=.35;rough=.88;windK=.75;
      }else if(pK<3.5){
        H=mix(.45,.95,pSz);W=mix(.48,.96,max(pR1,.30));reach=220.;amt=uPlAmt.x;colIdx=1.;
        cRoot=uPlC[3]*.42;cTip=uPlC[3]*.94;trans=.65;rough=.88;windK=.95;
      }else if(pK<4.5){
        H=mix(.40,.95,pSz)*uPlSize.y;W=mix(.56,1.25,max(pSz,.35))*uPlSize.y;reach=105.;amt=uPlAmt.y;colIdx=2.;
        cRoot=uPlC[4]*.40;cTip=uPlC[4]*mix(.86,1.08,pV);trans=.50;rough=.80;windK=.45;
      }else if(pK<5.5){
        H=mix(.38,.88,pSz)*uPlSize.y;W=mix(.52,1.18,max(pSz,.30))*uPlSize.y;reach=95.;amt=uPlAmt.y;colIdx=2.;
        if(pV>.58&&pV<.9){H*=1.22;W*=1.25;}
        cRoot=uPlC[5]*.52;cTip=uPlC[5]*mix(.86,1.04,pV);trans=.32;rough=.66;windK=.35;
      }else{
        H=mix(.45,1.15,pSz);W=mix(.42,.86,pR1);reach=155.;amt=uPlAmt.w;colIdx=3.;isHang=1.;
        cRoot=uPlC[3]*.38;cTip=mix(uPlC[3],uPlC[1]*.75,.20)*.82;trans=.55;rough=.90;windK=.85;
      }
      float dryK=step(1.-uPlA.w*.6,fract(pC*7.13+pR1*3.7));
      if(pV>.9&&pK>3.5&&pK<5.5)dryK=1.;
      vec3 dryC=uPlC[8]*(.68+.34*pC);
      cTip=mix(cTip,dryC,dryK*.78);cRoot=mix(cRoot,dryC*.55,dryK*.55);
      reach*=uPlQ.y;
      float pShow=smoothstep(0.,.3,1.-aA.w/max(uPlQ.x,1e-4))*(1.-smoothstep(reach*.72,reach,pD))*amt*uPlA.x*uPlA.y;
      float pOn=step(.001,pShow);
      float pSc=mix(.45,1.,sqrt(min(pShow,1.)));
      H*=pSc;W*=pSc;
      /*GS_PL_GROW*/
      float cy=cos(pYaw),sy=sin(pYaw);
      vec2 locXZ=vec2(position.x*cy-position.z*sy,position.x*sy+position.z*cy)*W;
      float pG=plGust(pRoot);vec2 wb=uGrassWind.xy*(.04+.28*pG)*uGrassA.z*uPlA.z*windK;
      if(isHang>.5){
        vec2 outDir=length(pOut)>.05?normalize(pOut):vec2(cy,sy);
        vec3 hangDisp=vec3(locXZ.x,-pT*H,locXZ.y)+vec3(outDir.x,0.,outDir.y)*(.22+.28*sqrt(pT))*W+vec3(wb.x,0.,wb.y)*pT*pT*H*.7;
        plPos=pRoot+hangDisp*pOn;
        vPlUv=vec2((colIdx+mix(.006,.994,aVegUv.x))*.25,0.5+mix(.004,.996,1.-aVegUv.y)*.5);
      }else{
        plPos=pRoot-vec3(0.,.15,0.)*pOn+(vec3(locXZ.x,pT*H,locXZ.y)+vec3(wb.x,0.,wb.y)*pT*pT*H)*pOn;
        vPlUv=vec2((colIdx+mix(.006,.994,aVegUv.x))*.25,0.5+mix(.004,.996,aVegUv.y)*.5);
      }
      objectNormal=normalize(vec3(0.,.90,0.)+(pTo/max(pD,1e-4))*.24-vec3(wb.x,0.,wb.y)*.25*pT);
      float pFar=smoothstep(14.,75.,pD);
      vec3 pDim=mix(vec3(1.),vec3(.62,.66,.66),pFar*.65);
      float pSh=.80+.26*pC;
      vPlRootC=cRoot*pSh*pDim;vPlTipC=cTip*pSh*pDim;vPlPlumeC=uPlC[1]*(.56+.20*pC)*pDim;
      vPlFlags=vec2(accentK,trans);vPlCol=vPlTipC;vPlT=trans;vPlRough=rough;vPlLoc=vec3(0.);vPlLeaf=0.;`,SHRUB_VEG=SHRUB+`
      vPlUv=vec2(0.);vPlRootC=vec3(0.);vPlTipC=vec3(0.);vPlPlumeC=vec3(0.);vPlFlags=vec2(0.);`,BODY_VEG=`vec3 objectNormal;
      if(uPlKind<1.5){${LEAF_VEG}
      }else{${SHRUB_VEG}
      }`,BODY_VEG_GS=GSX?`vec3 objectNormal;
      if(uPlKind<1.5){${LEAF_VEG.split("aA.w").join("gsRank").replace("/*GS_PL_ROW*/",GS_ROW).replace("/*GS_PL_GROW*/","H*=gsG;W*=mix(.45,1.,gsG);pOn*=step(.001,gsG);")}
      }else{${one(one(SHRUB_VEG.split("aA.w").join("gsRank"),"vec3 pRoot=aA.xyz;vec3 pTo=cameraPosition-pRoot;float pD=length(pTo);","vec3 pRoot=aA.xyz;vec3 pTo=cameraPosition-pRoot;float pD=length(pTo);"+GS_ROW),`1e-4));
      vec3 q=position;`,`1e-4))*gsG;
      vec3 q=position;`)}
      }`:null,BODY_GS=vegLib?BODY_VEG_GS:GSX?bodyGS():null,CL=window.__FLOW2_VALLEY5_LIGHT__?.cloud,LFB=THREE.ShaderChunk?.lights_fragment_begin||"",CLA="? getShadow( directionalShadowMap[ i ]",cloudOk=!!(CL&&typeof CL.glsl=="string"&&CL.uniforms?.uV5LCl&&LFB.split(CLA).length===2),dirCloudAnchor="#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )",cloudLfbVeg=LFB.split(dirCloudAnchor).length===2?LFB.replace(dirCloudAnchor,`#if UNROLLED_LOOP_INDEX == 0
  directLight.color *= v5lCl;
#endif
`+dirCloudAnchor):LFB.replace(CLA,"? v5lCl * getShadow( directionalShadowMap[ i ]");state.clouds=cloudOk?"on":"no cloud shadows (light module off or changed)";const makeMaterial=(kind,name)=>{const material=new THREE.MeshStandardMaterial({color:16777215,roughness:.9,metalness:0,side:THREE.DoubleSide,fog:!0});return material.name="Flow2 plants "+name,material.onBeforeCompile=shader=>{Object.assign(shader.uniforms,{uGrassA:L.U.uGrassA,uGrassC:L.U.uGrassC,uGrassLod:L.UB.uGrassLod,uGrassWind:L.UB.uGrassWind},UP,haze?haze.uniforms:{},{uPlKind:{value:kind}},vegLib?{uVegAtlas:{value:vegAtlas}}:{},GSX?GSX.uniforms:{}),shader.vertexShader=shader.vertexShader.replace("#include <common>",`#include <common>
`+(vegLib?VERT_PARS_VEG:VERT_PARS)+(GSX?GSX.glsl:"")).replace("#include <beginnormal_vertex>",GSX?BODY_GS:vegLib?BODY_VEG:BODY).replace("#include <begin_vertex>","vec3 transformed=plPos;").replace("#include <project_vertex>",`#include <project_vertex>
      vAlpWorld=plPos;`);let f;vegLib?(f=shader.fragmentShader.replace("#include <common>",`#include <common>
      varying vec3 vPlCol;varying float vPlT;varying float vPlRough;varying vec3 vAlpWorld;varying vec3 vPlLoc;varying float vPlLeaf;varying vec2 vPlUv;varying vec3 vPlRootC;varying vec3 vPlTipC;varying vec3 vPlPlumeC;varying vec2 vPlFlags;uniform sampler2D uVegAtlas;
`+(haze?haze.decl:"")+`
      float plHashF(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
      float plNoiseF(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
        return mix(mix(mix(plHashF(i),plHashF(i+vec3(1,0,0)),f.x),mix(plHashF(i+vec3(0,1,0)),plHashF(i+vec3(1,1,0)),f.x),f.y),mix(mix(plHashF(i+vec3(0,0,1)),plHashF(i+vec3(1,0,1)),f.x),mix(plHashF(i+vec3(0,1,1)),plHashF(i+vec3(1,1,1)),f.x),f.y),f.z);}`).replace("#include <map_fragment>",`float plTrans=vPlT;
      if(vPlLeaf>1.5){
        diffuseColor.rgb=max(vPlCol,vec3(0.));
        float fw=length(fwidth(vPlLoc));
        ${OLD_SHRUBS?"":`float faceV=abs(dot(normalize(vNormal),normalize(vViewPosition)));float edgeK=1.-smoothstep(.6,1.2,fw);
        float leafN=plNoiseF(vPlLoc*.5+1.3)*.62+plNoiseF(vPlLoc*1.15+4.1)*.38*(1.-smoothstep(.25,.6,fw));
        if(faceV<(1.05*leafN-.2)*edgeK||leafN<.2*edgeK*(1.-faceV*.7))discard;`}float kd=1.-smoothstep(.35,1.1,fw),kc=1.-smoothstep(1.4,4.5,fw);
        float lv=plNoiseF(vPlLoc)*.6+plNoiseF(vPlLoc*2.3+3.1)*.4,cv=plNoiseF(vPlLoc*.27+7.7);
        diffuseColor.rgb*=mix(1.,mix(.5,1.22,smoothstep(.3,.7,cv)),kc)*mix(1.,mix(.45,1.3,smoothstep(.25,.75,lv)),kd);
      }else{
        vec4 vt=texture2D(uVegAtlas,vPlUv);
        float alphaBoost=1.+0.18*clamp(length(fwidth(vPlUv))*256.-0.5,0.,2.);
        if(vt.a*alphaBoost<0.46)discard;
        float pTipT=pow(smoothstep(0.06,0.95,vt.r),1.30);
        vec3 pCol=mix(vPlRootC,vPlTipC*(1.+0.08*smoothstep(0.65,1.,vt.r)),pTipT)*(0.48+0.45*vt.g);
        if(vPlFlags.x>0.5)pCol=mix(pCol,vPlPlumeC*(0.62+0.32*vt.g),smoothstep(0.55,0.85,vt.b));
        diffuseColor.rgb=max(pCol,vec3(0.));
        plTrans=vPlFlags.y*mix(0.25,0.72,vt.r);
      }`).replace("#include <roughnessmap_fragment>","float roughnessFactor=vPlRough;").replace("#include <normal_fragment_maps>","normal=normalize(vNormal);").replace("#include <lights_fragment_end>",`#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
        reflectedLight.directDiffuse+=directionalLights[0].color*diffuseColor.rgb*(RECIPROCAL_PI*.42*max(plTrans,0.)*pow(max(-dot(normalize(vViewPosition),directionalLights[0].direction),0.),2.));
      #endif`),haze&&(f=f.replace("#include <fog_fragment>",haze.block)),cloudOk&&(Object.assign(shader.uniforms,{uV5LCl:CL.uniforms.uV5LCl}),f=f.replace("#include <common>",()=>`#include <common>
`+CL.glsl).replace("#include <lights_fragment_begin>",()=>`float v5lCl=1.-uV5LCl.x*v5lCloud(vAlpWorld.xz);
`+LFB.replace(CLA,"? v5lCl * getShadow( directionalShadowMap[ i ]"))),BKFIX&&(f=f.replace("#include <dithering_fragment>",`gl_FragColor.rgb=max(gl_FragColor.rgb,vec3(0.));
#include <dithering_fragment>`),(window.__FLOW2_BK__||={}).plants="on")):(f=shader.fragmentShader.replace("#include <common>",`#include <common>
      varying vec3 vPlCol;varying float vPlT;varying float vPlRough;varying vec3 vAlpWorld;varying vec3 vPlLoc;varying float vPlLeaf;
`+(haze?haze.decl:"")+`
      float plHashF(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
      float plNoiseF(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
        return mix(mix(mix(plHashF(i),plHashF(i+vec3(1,0,0)),f.x),mix(plHashF(i+vec3(0,1,0)),plHashF(i+vec3(1,1,0)),f.x),f.y),mix(mix(plHashF(i+vec3(0,0,1)),plHashF(i+vec3(1,0,1)),f.x),mix(plHashF(i+vec3(0,1,1)),plHashF(i+vec3(1,1,1)),f.x),f.y),f.z);}`).replace("#include <map_fragment>",`diffuseColor.rgb=vPlCol;
      if(vPlLeaf>1.5){
        /* the shrub's leaf clusters: lighter tufts and dark gaps, only while a pixel can hold them */
        float fw=length(fwidth(vPlLoc));
        ${OLD_SHRUBS?"":`/* a broken, leafy edge: toward the silhouette the crown thins into leaf clusters (gone at a distance, so nothing sparkles) */
        float faceV=abs(dot(normalize(vNormal),normalize(vViewPosition)));float edgeK=1.-smoothstep(.6,1.2,fw);
        float leafN=plNoiseF(vPlLoc*.5+1.3)*.62+plNoiseF(vPlLoc*1.15+4.1)*.38*(1.-smoothstep(.25,.6,fw));
        if(faceV<(1.05*leafN-.2)*edgeK||leafN<.2*edgeK*(1.-faceV*.7))discard;`}float kd=1.-smoothstep(.35,1.1,fw),kc=1.-smoothstep(1.4,4.5,fw);
        float lv=plNoiseF(vPlLoc)*.6+plNoiseF(vPlLoc*2.3+3.1)*.4,cv=plNoiseF(vPlLoc*.27+7.7);
        diffuseColor.rgb*=mix(1.,mix(.5,1.22,smoothstep(.3,.7,cv)),kc)*mix(1.,mix(.45,1.3,smoothstep(.25,.75,lv)),kd);
      }else if(vPlLeaf>.5){
        /* a broad leaf's midrib and a little sheen falling off to its edges */
        float rib=1.-smoothstep(.0,.09,abs(vPlLoc.x));
        diffuseColor.rgb*=mix(.86,1.08,1.-abs(vPlLoc.x)*1.6)+rib*.12;
      }`).replace("#include <roughnessmap_fragment>","float roughnessFactor=vPlRough;").replace("#include <normal_fragment_maps>","normal=normalize(vNormal)*(vPlLeaf>.5&&vPlLeaf<1.5?faceDirection:1.);").replace("#include <lights_fragment_end>",`#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
        /* light through thin leaves when the sun is ahead of the lens */
        reflectedLight.directDiffuse+=directionalLights[0].color*diffuseColor.rgb*(RECIPROCAL_PI*.42*vPlT*pow(max(-dot(normalize(vViewPosition),directionalLights[0].direction),0.),2.));
      #endif`),haze&&(f=f.replace("#include <fog_fragment>",haze.block)),cloudOk&&(Object.assign(shader.uniforms,{uV5LCl:CL.uniforms.uV5LCl}),f=f.replace("#include <common>",()=>`#include <common>
`+CL.glsl).replace("#include <lights_fragment_begin>",()=>`float v5lCl=1.-uV5LCl.x*v5lCloud(vAlpWorld.xz);
`+LFB.replace(CLA,"? v5lCl * getShadow( directionalShadowMap[ i ]"))),BKFIX&&(f=bkFix(f))),shader.fragmentShader=f},material.customProgramCacheKey=()=>(cloudOk?"cl-":"")+"flow2-plants"+(haze?"-haze":"")+(OLD_SHRUBS?"-2":"-3")+(BKFIX?"-bk":"")+(GSX?"-gs1":"")+(vegLib?"-o15veg":""),material},makeSet=(shape,material,name,recvShadow=!0)=>{const set={g:null,n:0,start:-1,count:0,rows:null},mesh=set.mesh=new THREE.Mesh(new THREE.BufferGeometry,material);return mesh.name="Flow2 plants \xB7 "+name,mesh.frustumCulled=!1,mesh.castShadow=!1,mesh.receiveShadow=recvShadow,mesh.renderOrder=1,mesh.matrixAutoUpdate=!1,mesh.visible=!1,set.load=data=>{const n=data.n,g=new THREE.InstancedBufferGeometry;g.setAttribute("position",new THREE.BufferAttribute(shape.p,3)),shape.uv&&g.setAttribute("aVegUv",new THREE.BufferAttribute(shape.uv,2)),g.setIndex(shape.ix);const fb=new IB(data.f.length?data.f:new Float32Array(4),4,1),bb=new IB(data.b.length?data.b:new Uint8Array(8),8,1);for(const buffer of[fb,bb])buffer.onUpload(function(){this.array=null});const old=set.g;Object.assign(set,{g,fb,bb,n,rows:data.row,start:-1,count:0}),mesh.geometry=g,set.window(0,0),old?.dispose()},set.window=(start,length)=>{const{g,fb,bb,n}=set;g&&(start=Math.max(0,Math.min(n,start)),length=Math.max(0,Math.min(n-start,length)),start!==set.start&&(g.setAttribute("aA",new IA(fb,4,start*4,!1)),g.setAttribute("aB",new IA(bb,4,start*8,!0)),g.setAttribute("aC",new IA(bb,4,start*8+4,!0)),set.start=start),g.instanceCount=length,set.count=length,mesh.visible=length>0)},set},mFar=makeMaterial(0,"reeds"),mNear=makeMaterial(1,"ferns"),mShrub=makeMaterial(2,"shrubs"),trio=(tag="")=>({far:makeSet(leafShape,mFar,"reeds, rushes, sedges"+tag,!0),near:makeSet(leafShape,mNear,"ferns, leaves, hanging grass"+tag,!0),shrub:makeSet(shrubShape,mShrub,"shrubs"+tag,!0)});return{...trio(),trio}}let live=null,ground=null,job=0,timer=0,GSX=null;const pseg=new Map,psList=s=>[s.shrub,s.far,s.near],psEncode=res=>{for(const s of[res.far,res.near,res.shrub]){const f=s.f,row=s.row;for(let i=0;i<row.length-1;i++)for(let n=row[i];n<row[i+1];n++)f[n*4+3]=i+Math.min(f[n*4+3],.99987)}},segData=(d,i0,i1)=>{const a=d.row[i0],e=d.row[i1],nR=i1-i0,row=new Uint32Array(nR+2);for(let l=0;l<=nR;l++)row[l]=d.row[i0+l]-a;return row[nR+1]=e-a,{n:e-a,f:d.f.subarray(a*4,e*4),b:d.b.subarray(a*8,e*8),row}};function psCreate(k,sets){const sg=GSX.seg[k],res=live.res;sets||=live.trio(" \xB7 rows "+sg.i0+"-"+sg.i1);for(const[s,d]of[[sets.shrub,res.shrub],[sets.far,res.far],[sets.near,res.near]])s.load(segData(d,sg.i0,sg.i1)),s.mesh.visible=!1;live.added&&ground.ctx.canyon.scene.add(sets.shrub.mesh,sets.far.mesh,sets.near.mesh);const p={sets,warm:0,bytes:(sets.shrub.n+sets.far.n+sets.near.n)*24};return pseg.set(k,p),p}function psFree(k){const p=pseg.get(k);if(p){for(const s of psList(p.sets))s.mesh.parent?.remove(s.mesh),s.g?.dispose(),s.g=null,s.rows=null;pseg.delete(k)}}function psFrame(row,high,rows,step,qv){const cut=GSX.front+2,win=r=>{const ahead=Math.ceil(r/step)+2,w=[Math.max(0,row-(high?ahead:5)),Math.min(rows-1,row+ahead)];return w[1]=Math.min(w[1],Math.max(w[0],cut)),w},ws=win(320*qv[1]),wf=win(250*qv[1]),wn=win(160*qv[1]),lo=Math.min(ws[0],wf[0],wn[0])-GSX.BEHIND,hi=Math.max(GSX.need[1],ws[1],wf[1]),segWin=(set,sg,w)=>{if(!set.rows)return;const nR=set.rows.length-2,l0=Math.max(0,Math.min(nR,w[0]-sg.i0)),l1=Math.max(0,Math.min(nR,w[1]-sg.i0));set.window(set.rows[l0],set.rows[l1]-set.rows[l0])};live.stage=Math.min(3,live.stage+1);let drawn=0,made=!1,bytes=0;for(const sg of GSX.seg){let p=pseg.get(sg.k);if(!(sg.i1>lo-8&&sg.i0<=hi+8)){p&&psFree(sg.k);continue}if(!p){if(made||!(sg.i1>lo&&sg.i0<=hi))continue;p=psCreate(sg.k),made=!0}const s=p.sets;bytes+=p.bytes,s.far.mesh.parent||ground.ctx.canyon.scene.add(s.shrub.mesh,s.far.mesh,s.near.mesh),segWin(s.shrub,sg,ws),segWin(s.far,sg,wf),segWin(s.near,sg,wn),live.stage<2&&(s.far.mesh.visible=!1),live.stage<3&&(s.near.mesh.visible=!1),p.warm<3&&(psList(s).forEach((x,q)=>{q>p.warm?x.mesh.visible=!1:q===p.warm&&!x.mesh.visible&&x.g&&(x.mesh.visible=!0,x.g.instanceCount=0)}),p.warm++);for(const x of psList(s))x.mesh.visible&&(drawn+=x.count)}state.drawn=drawn,state.megabytes=+(bytes/1048576).toFixed(2),state.stream={on:!0,resident:[...pseg.keys()].sort((a,b)=>a-b).join(","),gpuMB:state.megabytes,cpuMB:live.res?+((live.res.far.n+live.res.near.n+live.res.shrub.n)*24/1048576).toFixed(2):0}}async function adopt(res,staged){if(GSX){psEncode(res),live.res=res;for(const k of[...pseg.keys()])psFree(k)}else for(const[set,data]of[[live.shrub,res.shrub],[live.far,res.far],[live.near,res.near]])set.load(data),staged&&await nextFrame();Object.assign(state,res.counts,{instances:res.far.n+res.near.n+res.shrub.n,plantMs:res.ms,worstSliceMs:res.slice,megabytes:+((res.far.n+res.near.n+res.shrub.n)*24/1048576).toFixed(2)})}async function build(g){O15_VEG=O15V&&Q.get("o15veg")!=="0"&&!!window.__O15_VEG__,O15_VEG&&(state.vegCards="on"),ground=g,state.plants="waiting for the rocks",GSX=G.lib?.stream?.on?G.lib.stream:null,g.rocks=await rockFootprints(),state.plants="planting";const res=await plant(g,()=>!1);if(!res)return;for(live={...makeMeshes(g),added:!1,born:1/0,stage:0},await adopt(res,!1),GSX&&(psCreate(0,{far:live.far,near:live.near,shrub:live.shrub}).warm=3),state.plants="planted, waiting for the valley to be live";!pageLive();)await nextFrame();for(;!G.lib.live?.added;)await nextFrame();for(let q=0;q<8;q++)await nextFrame();const{THREE,renderer,canyon}=g.ctx,warm=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,depthBuffer:!0}),tc=performance.now();{const was=renderer.getRenderTarget();let wait=null;try{renderer.setRenderTarget(warm),wait=renderer.compileAsync(live.far.mesh,canyon.camera,canyon.scene)}catch{wait=null}finally{renderer.setRenderTarget(was)}try{await wait}catch{}}if(warm.dispose(),state.compileMs=Math.round(performance.now()-tc),await nextFrame(),GSX)for(const p of pseg.values())canyon.scene.add(...psList(p.sets).map(s=>s.mesh));else for(const set of[live.shrub,live.far,live.near])canyon.scene.add(set.mesh);api.meshes=[live.far.mesh,live.near.mesh,live.shrub.mesh],live.added=!0,live.born=performance.now()+30,state.plants="growing in"}function replant(pause=300){clearTimeout(timer),timer=setTimeout(async()=>{if(!ground||!live?.added)return;const id=++job;state.planting=!0;try{const res=await plant(ground,()=>id!==job);res&&id===job&&await adopt(res,!0)}catch(error){console.warn("flow2 plants: re-planting failed, the old plants stay",error)}id===job&&(state.planting=!1)},pause)}G.onScatter=g=>{g.rocks=ground?.rocks||null,ground=g,replant(60)};const PLANT_KEYS=new Set(["reeds","reedBeds","ferns","shrubs","hangers","dry"]);api.diff=()=>{const out={};for(const k of Object.keys(DEFAULTS))JSON.stringify(T[k])!==JSON.stringify(DEFAULTS[k])&&(out[k]=clone(T[k]));return out};const save=()=>{try{const d=api.diff();Object.keys(d).length?localStorage.setItem(KEY,JSON.stringify(d)):localStorage.removeItem(KEY)}catch{}};api.set=(key,value)=>key in DEFAULTS?(T[key]=value,save(),PLANT_KEYS.has(key)&&replant(),!0):!1,api.reset=()=>{for(const k of Object.keys(DEFAULTS))T[k]=clone(DEFAULTS[k]);try{localStorage.removeItem(KEY)}catch{}replant(50)};let colours="",cMoss,cStraw,cSeed,cReed,cPlume,cRush,cSedge,cFern,cLeaf,cShrub,cWillow;function frame(now){if(requestAnimationFrame(frame),O11C3&&state.ready===!0&&canyonCovered())return;const shownG=G.lib?.U?.uGrassA?.value?.[0]??0,amt=cl(T.amount,0,1,1),qn=qNow();UW.uPlG.value[0]=Math.min(1,shownG)*amt*qn.on,UW.uPlG.value[1]=cl(T.turfTexture,0,2,1),UW.uPlG.value[2]=cl(T.moss,0,2,1),UW.uPlG.value[3]=cl(T.straw,0,2,1),UW.uPlG2.value[0]=cl(T.damp,0,2,1),UW.uPlG2.value[1]=cl(T.mossStreaks,0,2,1),UW.uPlG2.value[2]=cl(T.tussockShade,0,2,1);let coloursChanged;if(O11C3)coloursChanged=T.mossColour!==cMoss||T.strawColour!==cStraw||T.seedColour!==cSeed||T.reedColour!==cReed||T.plumeColour!==cPlume||T.rushColour!==cRush||T.sedgeColour!==cSedge||T.fernColour!==cFern||T.leafColour!==cLeaf||T.shrubColour!==cShrub||T.willowColour!==cWillow,coloursChanged&&(cMoss=T.mossColour,cStraw=T.strawColour,cSeed=T.seedColour,cReed=T.reedColour,cPlume=T.plumeColour,cRush=T.rushColour,cSedge=T.sedgeColour,cFern=T.fernColour,cLeaf=T.leafColour,cShrub=T.shrubColour,cWillow=T.willowColour);else{const key=[T.mossColour,T.strawColour,T.seedColour,...COLOUR_KEYS.map(k=>k&&T[k])].join();coloursChanged=key!==colours,coloursChanged&&(colours=key)}if(coloursChanged){UW.uPlMossC.value=lin(T.mossColour),UW.uPlStrawC.value=lin(T.strawColour);const c=UP.uPlC.value;COLOUR_KEYS.forEach((k,q)=>{const v=lin(k?T[k]:"#9c8f62");c[q*3]=v[0],c[q*3+1]=v[1],c[q*3+2]=v[2]});const sc=lin(T.seedColour);G.lib.UB.uGrassSeedC.value=sc}if(G.lib?.UB?.uGrassSeed&&(G.lib.UB.uGrassSeed.value[0]=cl(T.seeds,0,2,1)*amt*qn.on),!live)return;const still=reduced.matches,grown=now<live.born?0:still?1:smooth(0,1400,now-live.born),qv=UP.uPlQ.value;qv[0]=qStart.dens?Math.min(1,qn.dens/qStart.dens):0,qv[1]=qn.reach,qv[2]=qStart.shrubs?Math.min(1,qn.shrubs/qStart.shrubs):0;const a=UP.uPlA.value;a[0]=Math.min(1,shownG)*amt*qn.on,a[1]=grown,a[2]=cl(T.wind,0,3,1),a[3]=cl(T.dry,0,1,.3);const m=UP.uPlAmt.value;m[0]=Math.min(1,cl(T.reeds,0,2,1)),m[1]=Math.min(1,cl(T.ferns,0,2,1)),m[2]=Math.min(1,cl(T.shrubs,0,2,1)),m[3]=Math.min(1,cl(T.hangers,0,2,1));const s=UP.uPlSize.value;if(s[0]=cl(T.reedHeight,.3,2.5,1),s[1]=cl(T.fernSize,.3,2.5,1),s[2]=cl(T.shrubSize,.3,2.5,1),!live.added||a[0]*grown<=.001){live.far.mesh.visible=live.near.mesh.visible=live.shrub.mesh.visible=!1;for(const p of pseg.values())for(const s2 of psList(p.sets))s2.mesh.visible=!1;state.drawn=0;return}const{rows,step}=ground.ctx,cam=ground.ctx.canyon.camera,row=G.state.row??0,high=cam.position.y>7;if(GSX){psFrame(row,high,rows,step,qv),!state.ready&&grown>=1&&(state.ready=!0,state.plants="on",resolveReady(state));return}const span=(set,reach)=>{if(!set.rows)return;const ahead=Math.ceil(reach/step)+2,r0=Math.max(0,row-(high?ahead:5)),r1=Math.min(rows-1,row+ahead);set.window(set.rows[r0],set.rows[r1]-set.rows[r0])};live.stage=Math.min(3,live.stage+1),span(live.shrub,320*qv[1]),span(live.far,250*qv[1]),span(live.near,160*qv[1]),live.stage<2&&(live.far.mesh.visible=!1),live.stage<3&&(live.near.mesh.visible=!1),state.drawn=live.far.count+live.near.count+live.shrub.count,!state.ready&&grown>=1&&(state.ready=!0,state.plants="on",resolveReady(state))}requestAnimationFrame(frame),G.ground.then(g=>build(g)).catch(error=>{state.plants="failed: "+(error?.message||error),console.warn("flow2 plants: nothing planted",error),resolveReady(state)}),Object.defineProperty(state,"wall",{get(){return api.wall.state},enumerable:!0})})();