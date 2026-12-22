/* prototypes/index1-5-flow/flow2-day.js */
try{
(()=>{const Q=new URLSearchParams(location.search);if(Q.get("day")==="0")return;const num=(key,fallback)=>{const v=parseFloat(Q.get(key));return Number.isFinite(v)?v:fallback},clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)},lerp=(a,b,t)=>a+(b-a)*t,T={strength:num("dayStrength",1),holdSun:Q.get("daySun")!=="move",aerial:1,step:num("dayStep",.15),open:[6.7,7.5],logo:9,hold:10.2,valley:Q.get("dayValley")==="1"?[[2.35,10.2],[5,13],[6.8,15.2],[7.8,16.6],[10.18,17.6]]:[[2.35,10.2],[10.18,10.2]],cards:Q.get("dayValley")==="1"?17.8:10.2,sea:[17.7,19.2],stops:[{hour:6.5,gain:1,top:["#6f8fc4",.08],mid:["#c9c6dc",.08],horizon:["#f6dccb",.3],fog:["#ecdedd",.18],sun:["#ffd8b4",.45],cloudLit:["#ffeadb",.25],cloudShade:["#9aa3c4",.1],shadow:["#9aa6cf",.08],sea:["#7e90bd",.08]},{hour:8.5,gain:1.02,horizon:["#fbeede",.14],fog:["#f1ebe6",.08],sun:["#fff0dc",.15]},{hour:10.2,gain:1},{hour:13,gain:1},{hour:15.2,gain:1,horizon:["#f7e3c4",.2],fog:["#efe2cf",.12],sun:["#ffe2b6",.3],cloudLit:["#fff0d8",.2]},{hour:16.6,gain:1,top:["#6d78b8",.3],mid:["#c79aa6",.34],horizon:["#ffc78e",.62],fog:["#f3bf9f",.46],sun:["#ffb26e",.58],cloudLit:["#ffd3a6",.6],cloudShade:["#9084ac",.4],shadow:["#8482b8",.32],sea:["#66709f",.22]},{hour:17.6,gain:.98,top:["#4f5aa6",.4],mid:["#b384ac",.45],horizon:["#ff9f86",.62],fog:["#d6a0b4",.5],sun:["#ff9a72",.7],cloudLit:["#f6b4b0",.6],cloudShade:["#70699f",.4],shadow:["#6c6eb0",.3],sea:["#505c98",.34]},{hour:18.5,gain:.84,top:["#343d8a",.58],mid:["#8468b4",.55],horizon:["#e594ac",.5],fog:["#9d8cc4",.55],sun:["#f2a0b4",.6],cloudLit:["#c9a6d2",.55],cloudShade:["#55559a",.55],shadow:["#5a5fae",.5],sea:["#3d4a8c",.45]},{hour:19.5,gain:.72,top:["#111a48",.72],mid:["#2c3877",.64],horizon:["#646bb0",.52],fog:["#3b4788",.58],sun:["#aab6ee",.5],cloudLit:["#8c98d2",.5],cloudShade:["#2c356a",.6],shadow:["#38458a",.55],sea:["#1c2858",.58]}]},ROLES=["top","mid","horizon","fog","sun","cloudLit","cloudShade","shadow","sea"],SUN=[[5.5,1.3],[7,3.4],[11.5,5.1],[15,4.5],[16.4,3.2],[17.7,1.65],[18.5,.05],[20,0]];function sunAt(h,P){let i=0;for(;i<SUN.length-2&&h>SUN[i+1][0];)i++;const a=SUN[i],b=SUN[i+1],elevation=clamp(Math.sin((h-6)/12*Math.PI)*48*(Number.isFinite(+P.elevation)?+P.elevation:1),-24,82),daylight=smooth(-5,5,elevation);return{intensity:lerp(a[1],b[1],smooth(a[0],b[0],h))*(Number.isFinite(+P.sun)?+P.sun:1)*daylight,daylight}}const state={hour:0,on:!1,why:"not called yet"},rgb=h=>{const m=/^#?([0-9a-f]{6})$/i.exec(String(h||""));return m?[0,2,4].map(i=>parseInt(m[1].slice(i,i+2),16)):null},hex=c=>"#"+c.map(v=>Math.round(clamp(v,0,255)).toString(16).padStart(2,"0")).join(""),mixHex=(a,b,t)=>{const p=rgb(a),q=rgb(b);return p&&q?hex(p.map((v,i)=>v+(q[i]-v)*t)):a},fromColor=c=>"#"+c.getHexString();let cacheHour=NaN,cacheStrength=NaN,G=null;function gradeAt(h){if(h===cacheHour&&T.strength===cacheStrength&&G)return G;const S=T.stops;let i=0;for(;i<S.length-2&&h>S[i+1].hour;)i++;const a=S[i],b=S[i+1],t=smooth(a.hour,b.hour,h),out={gain:1+(lerp(a.gain,b.gain,t)-1)*Math.min(1,T.strength)};for(const role of ROLES){const x=a[role],y=b[role];if(!x&&!y){out[role]=null;continue}const tx=rgb((x||y)[0]),ty=rgb((y||x)[0]),amount=lerp(x?x[1]:0,y?y[1]:0,t)*T.strength;out[role]=amount>.001?[tx.map((v,k)=>v+(ty[k]-v)*t),Math.min(1,amount)]:null}return cacheHour=h,cacheStrength=T.strength,G=out,out}function tone(colour,role,share=1,gain=!0){const c=rgb(colour);if(!c)return colour;const g=G[role],out=g?c.map((v,i)=>v+(g[0][i]-v)*g[1]*share):c;return hex(gain?out.map(v=>v*G.gain):out)}function toneLinear(c,role,share=1){const g=G[role];return g?c.map((v,i)=>{const tint=Math.pow(g[0][i]/255,2.2);return(v+(tint-v)*g[1]*share)*G.gain}):c.map(v=>v*G.gain)}let exact=NaN,given=NaN;function hour(at){return exact=place(at),given=T.step>0?Math.round(exact/T.step)*T.step:exact,given}function place({progress,clock,logoStart,logoEnd,portfolio,world}){if(world?.seaLeg&&Number.isFinite(world.y)){const a=world.seaMin,b=world.seaMax;return lerp(T.sea[0],T.sea[1],Number.isFinite(a)&&Number.isFinite(b)&&b>a?smooth(a,b,world.y):0)}if(portfolio?.open)return T.cards;if(progress<.52)return lerp(T.open[0],T.open[1],smooth(0,.52,progress));if(progress<logoStart)return lerp(T.open[1],T.logo,smooth(.52,logoStart,progress));if(progress<logoEnd)return lerp(T.logo,T.hold,smooth(logoStart,logoEnd,progress));const V=T.valley;if(clock<=V[0][0])return T.hold;for(let i=0;i<V.length-1;i++)if(clock<=V[i+1][0])return lerp(V[i][1],V[i+1][1],(clock-V[i][0])/(V[i+1][0]-V[i][0]));return V[V.length-1][1]}const base=new Map,wrote=new Map;function held(object,key,id,fn){if(!object||typeof object[key]!="string")return;object[key]!==wrote.get(id)&&base.set(id,object[key]);const out=fn(base.get(id));object[key]!==out&&(object[key]=out),wrote.set(id,out)}let skyTargets=null,autoSet=!1;function grade({light,CONFIG,hour:h}){if(!light||!CONFIG)return;if(autoSet||(autoSet=!0,CONFIG.sceneDaylight&&(CONFIG.sceneDaylight.auto=1)),!light.enabled){state.on=!1,state.why="the scene has its daylight at rest here";return}const hr=Number.isFinite(exact)&&Math.abs(h-given)<1e-6?clamp(exact,5.5,20):Number.isFinite(light.hour)?light.hour:h;state.hour=hr,state.on=!0,state.why="on",gradeAt(hr);const L=CONFIG.alpineLight,F=CONFIG.field,W=CONFIG.openingWorld,V=window.__FLOW2_VALLEY__,S=window.__MONTIS_STUDY__,progress=S?.journey?.progress??0,E={top:fromColor(light.skyTop),mid:fromColor(light.skyMid),horizon:fromColor(light.horizon),fog:fromColor(light.fog),sun:fromColor(light.sunColor),cloudLit:fromColor(light.cloudLit),cloudShade:fromColor(light.cloudShade),shadow:fromColor(light.shadow),sea:fromColor(light.sea)};if(L){const w=V?1-smooth(9.7,10.7,progress):0,vt=V?clamp(V.tone):0;V&&!skyTargets&&(skyTargets={...V.SKY_COLOURS});const blendHex=(a,b,t)=>mixHex(a,b,t),lightTarget=k=>V?.REAL?.colours?.[k]&&V?.HERO?.colours?.[k]?mixHex(V.REAL.colours[k],V.HERO.colours[k],vt):null,sky=[["skyZenith","top",E.top],["skyMid","mid",E.mid],["skyHorizon","horizon",E.horizon],["fogColor","fog",E.fog],["valleyHazeColor","fog",E.fog]];for(const[key,role,engine]of sky){const shown=skyTargets?.[key]?blendHex(engine,skyTargets[key],w*vt):engine,out=tone(shown,role);L[key]=out,V?.SKY_COLOURS&&key in V.SKY_COLOURS&&(V.SKY_COLOURS[key]=out)}const ground=hex(rgb(E.shadow).map(v=>v*.3)),lights=[["sunColor","sun",E.sun],["shadowColor","shadow",E.shadow],["groundColor","shadow",ground]];for(const[key,role,engine]of lights){const target=lightTarget(key),shown=target?blendHex(engine,target,w):engine,out=tone(shown,role,1,key!=="sunColor");L[key]=out,V?.LIGHT_COLOURS&&key in V.LIGHT_COLOURS&&(V.LIGHT_COLOURS[key]=out)}if(T.holdSun&&CONFIG.sceneDaylight){const P=CONFIG.sceneDaylight,az=+P.azimuth||0,el=clamp(48*(Number.isFinite(+P.elevation)?+P.elevation:1),-24,82);L.sunAzimuth=az,L.sunAzimuthAerial=az,L.sunElevation=el,L.sunElevationAerial=el,L.rimAzimuth=az,L.rimElevation=Math.max(-6,el-4),W&&(W.sunAzimuth=az,W.sunElevation=el)}if(CONFIG.sceneDaylight&&T.step>0){const sun=sunAt(hr,CONFIG.sceneDaylight),P=CONFIG.sceneDaylight;L.sunIntensity=sun.intensity,W&&(W.sunStrength=(.5*(Number.isFinite(+P.sun)?+P.sun:1)+sun.intensity*.17)*sun.daylight)}if(L.rimColor=tone(E.sun,"sun",1,!1),L.cloudLit=tone(E.cloudLit,"cloudLit"),L.cloudShade=tone(E.cloudShade,"cloudShade"),V?.tune&&V.REAL?.water&&V.HERO?.water)for(const k of["deep","shallow"]){const a=V.REAL.water[k],b=V.HERO.water[k];Array.isArray(a)&&Array.isArray(b)&&(V.tune[k]=toneLinear(a.map((x,i)=>x+(b[i]-x)*vt),"sea",k==="deep"?1:.7))}}F&&(held(F,"zenith","f:zenith",c=>tone(c,"top")),held(F,"top","f:top",c=>tone(c,"top",.8)),held(F,"upper","f:upper",c=>tone(c,"mid")),held(F,"horizon","f:horizon",c=>tone(c,"horizon")),held(F,"lower","f:lower",c=>tone(c,"sea",.8)),held(F,"floor","f:floor",c=>tone(c,"sea"))),W&&(W.seaTint=tone(E.sea,"sea"),W.hemiSky=tone(E.shadow,"shadow"),W.hemiGround=tone(hex(rgb(E.sea).map(v=>v*.55)),"sea"),W.sunColor=tone(E.sun,"sun",1,!1),W.glintColor=W.sunColor,W.glintTint=W.sunColor,W.moteColor=tone(E.cloudLit,"cloudLit")),T.aerial&&(held(CONFIG.watershedStyle,"skyColor","ws:sky",c=>tone(c,"mid")),held(CONFIG.watershedStyle,"mistColor","ws:mist",c=>tone(c,"fog")),held(CONFIG.watershedStyle,"rockColor","ws:rock",c=>tone(c,"cloudLit",.55)),held(CONFIG.watershedWater,"base","ww:base",c=>tone(c,"sea",.8)),held(CONFIG.watershedWater,"highlight","ww:high",c=>tone(c,"cloudLit",.7)))}Object.assign((window.__FLOW2_PRESET__||={}).sceneDaylight||={},{enabled:1,auto:1}),window.__FLOW2_DAY__={hour,grade,tune:T,state}})();
}catch(e){self.reportError?self.reportError(e):setTimeout(()=>{throw e})}
/* prototypes/index1-5-flow/flow2-valley3-water.js */
try{
(()=>{const Q=new URLSearchParams(location.search),O11C3=typeof document=="object"&&document.documentElement.hasAttribute("data-opt1211c")&&Q.get("opt1211c")!=="0"&&Q.get("o11c3")!=="0",canyonCovered=()=>document.hidden||window.__FLOW2_COVER__===!0||window.__FLOW2_TEX_ENGINE__?.state?.covered===!0&&!window.__FLOW2_FOREST_ATLAS__?.override?.on,on=Q.has("v3water")?Q.get("v3water"):Q.get("v3"),rise=document.documentElement.hasAttribute("data-rise-studio-pbr");if(on==="0"||!rise&&on!=="1"&&(window.__FLOW2_QUALITY__?.canyon||window.__FLOW2_QUALITY__)?.start==="low")return;const T={amount:1,chop:((key,fallback)=>{const v=parseFloat(Q.get(key));return Number.isFinite(v)?v:fallback})("v3chop",1.2),faces:2.2,crests:.14,bend:.28,mirror:.95,body:.5,floor:.03,streak:.55,slant:1.1,flow:[0,.55],time:.8,sun:{elevation:10,strength:.045,cap:6,walls:.7},shore:{foam:.85,shallow:.8,lift:.85,wall:.75}},state={water:"not built yet"},OPT3_W3=document.documentElement.hasAttribute("data-rise-opt3")&&Q.get("opt3")!=="0",H13_MIR=document.documentElement.hasAttribute("data-h13")&&Q.get("h13mirrorlod")!=="0",H13_CON=document.documentElement.hasAttribute("data-h13")&&Q.get("h13contact")!=="0",FUNC=OPT3_W3?`
    /* flow2 valley3 water (OPT3): skip sin/cos/sqrt when keep <= 0.0001 (bit-exact 0/255 diff!) */
    void f3wave(vec2 p,float px,float t,vec2 d,float k,float s,inout vec2 sl,inout float va,inout float hg){
      float keep=1.-smoothstep(.7,2.,px*k);
      if(keep>.0001){
        float ph=dot(p,d)*k-sqrt(9.81*k)*t;
        sl+=d*(s*keep*(cos(ph)+.32*cos(2.*ph+.6)));
        hg+=keep*s/k*(sin(ph)+.16*sin(2.*ph+.6));
      }
      va+=(1.-keep*keep)*.55*s*s;
    }
`:`
    /* flow2 valley3 water: one wave train, its slope added while it is larger than a pixel, its variance kept when it is not */
    void f3wave(vec2 p,float px,float t,vec2 d,float k,float s,inout vec2 sl,inout float va,inout float hg){
      float keep=1.-smoothstep(.7,2.,px*k);
      float ph=dot(p,d)*k-sqrt(9.81*k)*t;
      sl+=d*(s*keep*(cos(ph)+.32*cos(2.*ph+.6)));
      hg+=keep*s/k*(sin(ph)+.16*sin(2.*ph+.6));
      va+=(1.-keep*keep)*.55*s*s;
    }
`,PARS=`uniform vec4 uF3W,uF3B,uF3S,uF3Sun,uF3L;
uniform vec3 uF3Flow,uF3SunCol;
uniform float uF3Cap;
`,MAIN_ANCHOR="void main(){",SHORE_ANCHOR="if(uRiverSurface>.5&&uShore.w>.5){",VALLEY_GUARD="if(uF2Water.x>.001&&uRiverSurface>.5){",DITHER_ANCHOR="col+=montisDither(gl_FragCoord.xy)*mix(.004,.0006,uJourneyNight);",WATER=`
      /* flow2 valley3 water (flow2-valley3-water.js): the canyon river as water. Declared out here: the shore and the sun read them. */
      float f3w=0.,f3sig=0.,f3sky=1.;vec3 f3n=vec3(0.,1.,0.);
      if(uF3W.x>.001&&uRiverSurface>.5&&uF2Water.x>.001){
        f3w=clamp(uF3W.x*uF2Water.x*(1.-uJourneyNight),0.,1.);
        float f3px=fwidth(vWorld.x)+fwidth(vWorld.z)+1e-4;
        vec2 f3p=vWorld.xz+uF3Flow.xy*uSeaTime;
        float f3gust=.62+.38*smoothstep(.28,.78,seaNoise(f3p*.011+vec2(uSeaTime*.012,0.))*.65+seaNoise(f3p*.029-vec2(0.,uSeaTime*.017))*.35);
        vec2 f3pw=f3p+(vec2(seaNoise(f3p*.06),seaNoise(f3p*.06+vec2(5.2,1.3)))-.5)*2.4;
        vec2 f3sl=vec2(0.);float f3va=0.,f3hg=0.,f3t=uSeaTime*uF3Flow.z,f3g=uF3W.y*f3gust;
        f3wave(f3pw,f3px,f3t,vec2(.24,-.97),.62,.060*f3g,f3sl,f3va,f3hg);
        f3wave(f3pw,f3px,f3t,vec2(-.53,-.85),.97,.055*f3g,f3sl,f3va,f3hg);
        f3wave(f3pw,f3px,f3t,vec2(.71,-.70),1.53,.052*f3g,f3sl,f3va,f3hg);
        f3wave(f3pw,f3px,f3t,vec2(-.14,-.99),2.41,.050*f3g,f3sl,f3va,f3hg);
        f3wave(f3pw,f3px,f3t,vec2(.87,-.49),3.70,.046*f3g,f3sl,f3va,f3hg);
        f3wave(f3pw,f3px,f3t,vec2(-.80,-.60),5.80,.042*f3g,f3sl,f3va,f3hg);
        f3wave(f3pw,f3px,f3t,vec2(.43,-.90),9.10,.038*f3g,f3sl,f3va,f3hg);
        f3wave(f3pw,f3px,f3t,vec2(-.36,-.93),14.3,.034*f3g,f3sl,f3va,f3hg);
        f3wave(f3pw,f3px,f3t,vec2(.97,-.26),22.0,.030*f3g,f3sl,f3va,f3hg);
        f3wave(f3pw,f3px,f3t,vec2(-.62,-.78),34.0,.026*f3g,f3sl,f3va,f3hg);
        f3wave(f3pw,f3px,f3t,vec2(.18,-.98),52.0,.022*f3g,f3sl,f3va,f3hg);
        f3n=normalize(vec3(nrm.x-f3sl.x,nrm.y,nrm.z-f3sl.y));
        float f3foot=fwidth(f3sl.x)+fwidth(f3sl.y);
        f3sig=sqrt(f3va+.3*f3foot*f3foot+.00025);
        /* seen at a slant, the faces turned toward the lens are the ones in view: far water mirrors less and shows itself */
        float f3c=min(1.,clamp(dot(f3n,V),0.,1.)+uF3B.w*f3sig);
        float f3F=.02+.98*pow(1.-f3c,5.);
        /* the canyon in the water, bent by the waves and drawn out toward the lens */
        vec4 f3m=uF2MirrorMatrix*vec4(vWorld,1.);
        vec3 f3vn=mat3(viewMatrix)*(f3n-vec3(0.,1.,0.));
        vec2 f3uv=f3m.xy/max(f3m.w,1e-4)+vec2(f3vn.x,-f3vn.z)*uF3W.z;
        vec2 f3e=vec2(0.,f3sig*uF3B.z);
        ${H13_MIR?`/* H13 mirrorlod: two reads, each as wide as the waves under this pixel spread the picture */
        float h13L=log2(1.+f3sig*uF3B.z*float(textureSize(uF2Mirror,0).y)*.5);
        vec3 f3R=textureLod(uF2Mirror,clamp(f3uv,vec2(.002),vec2(.998)),h13L+.25).rgb*.55
          +textureLod(uF2Mirror,clamp(f3uv-f3e*.8,vec2(.002),vec2(.998)),h13L+.7).rgb*.45;`:`vec3 f3R=texture2D(uF2Mirror,clamp(f3uv+f3e*.35,vec2(.002),vec2(.998))).rgb*.3
          +texture2D(uF2Mirror,clamp(f3uv-f3e*.15,vec2(.002),vec2(.998))).rgb*.3
          +texture2D(uF2Mirror,clamp(f3uv-f3e*.7,vec2(.002),vec2(.998))).rgb*.25
          +texture2D(uF2Mirror,clamp(f3uv-f3e*1.3,vec2(.002),vec2(.998))).rgb*.15;`}
        f3R=min(f3R,uF2Fog.rgb*2.2+.15);
        /* where the water mirrors rock rather than sky. In the sun's path the mirrored ray runs toward the sun, so this also
           says whether a wall stands between that water and the sun: there the path is in the wall's shadow */
        f3sky=smoothstep(.14,.42,dot(f3R,vec3(.2126,.7152,.0722))/max(dot(uF2Fog.rgb,vec3(.2126,.7152,.0722)),.05));
        vec3 f3body=mix(uF2Shallow,uF2Deep,1.-exp(-max(-vShore.x,0.)*uF2Tone.x))*uB3Body;
        /* the body is lit unevenly: faces turned to the sun take more light in, the thin crests let more of it back out */
        vec2 f3sh=normalize(uF3Sun.xz+vec2(1e-4));
        f3body*=max(.35,1.+uF3L.x*dot(-f3sl,f3sh)+uF3L.y*clamp(f3hg/.05,-1.,1.));
        vec3 f3col=mix(f3body,f3R,clamp(f3F*uF3W.w+uF3B.y,0.,1.));
        f3col=mix(f3col,uF2Fog.rgb,1.-exp(-pow(uF2Fog.a*vDist,2.)));
        col=mix(col,f3col,f3w);
      }
`.replace("uB3Body","uF3B.x"),SUN=`
      /* flow2 valley3 water: the sun on the water, from the slopes themselves (glints near the lens, a soft column far off) */
      if(f3w>.001&&uF3Sun.w>.001){
        vec3 f3H=normalize(uF3Sun.xyz+V);
        vec2 f3d=f3n.xz/max(f3n.y,.02)-f3H.xz/max(f3H.y,.02);
        float f3s2=2.*f3sig*f3sig+.0006;
        float f3P=exp(-dot(f3d,f3d)/f3s2)/(3.14159*f3s2);
        float f3Fh=.02+.98*pow(1.-clamp(dot(V,f3H),0.,1.),5.);
        float f3g=f3P*f3Fh/(4.*max(V.y,.06)*pow(max(f3H.y,.1),4.));
        col+=uF3SunCol*min(f3g*uF3Sun.w,uF3Cap)*f3w*mix(1.,f3sky,uF3L.z)*smoothstep(4.,18.,vDist)*(1.-smoothstep(900.,2600.,vDist));
      }
`,SHORE_EDITS=[["col=mix(col,mix(col,bedTint,.62)+.035,shallow*.55*vis);","col=mix(col,mix(col,bedTint,.62)+.035,shallow*.55*vis*(1.-uF3S.y*f3w));"+(H13_CON?"\n        /* H13 contact: wet and dark where the water meets stone; the shore foam is drawn after it and stays light */\n        col*=mix(1.,mix(.52+.48*aer,1.,smoothstep(0.,1.6+2.*px,edge)),f3w);":"")],["col=mix(col,wallCol,bank*uShore.z*(.30+.70*grazing)*.62*vis*broken);","col=mix(col,wallCol,bank*uShore.z*(.30+.70*grazing)*.62*vis*broken*(1.-uF3S.w*f3w));"],["float lace=mix(.60,",`hug=mix(hug,(1.-smoothstep(.04+px,.5+px*1.5,inward+(n1-.5)*.45))*.85,f3w*uF3S.x);
        float lace=mix(.60,`],["float foamAmt=uShore.x*vis*(hug*lace+trail)*(1.-.88*aer);","float foamAmt=uShore.x*vis*(hug*lace+trail*(1.-uF3S.x*f3w))*(1.-.88*aer);"],["float lift=uShoreTone.x*(1.-smoothstep(.16,.52,waterL))*vis*(.28+.42*nearBank)*(1.-.5*aer);","float lift=uShoreTone.x*(1.-smoothstep(.16,.52,waterL))*vis*(.28+.42*nearBank)*(1.-.5*aer)*(1.-uF3S.z*f3w);"]];function install({THREE,seaMaterial,journey,CONFIG}){if(!THREE||!seaMaterial?.isShaderMaterial){state.water="no canyon river";return}const V=window.__FLOW2_VALLEY__;if(V?.state?.water!=="on"){state.water="flow2-valley.js has no water here ("+(V?.state?.water||"not loaded")+"): the river stays as it is";return}let fs=seaMaterial.fragmentShader;const once=a=>fs.split(a).length===2;if(!once(MAIN_ANCHOR)||!once(SHORE_ANCHOR)||!once(DITHER_ANCHOR)||!fs.includes("uniform sampler2D uF2Mirror")||!fs.includes("vec3 V=normalize(cameraPosition-vWorld);")){state.water="the river shader has changed: left as it is",console.warn("flow2 valley3 water: anchors not found; the river stays as it was");return}if(fs=PARS+fs.replace(MAIN_ANCHOR,FUNC+"    "+MAIN_ANCHOR).replace(SHORE_ANCHOR,WATER+"      "+SHORE_ANCHOR),OPT3_W3){const V_ANC="vec3 V=normalize(cameraPosition-vWorld);",C_ANC="vec3 col=montisChrome(",HZ_ANC="float hz=smoothstep(uHaze.x,uHaze.y,vDist);",RF_ANC="float riverFog=mix(",M_ANC="col=mix(col,mountainWater,uJourneyNight);";fs.split(V_ANC).length===2&&fs.split(C_ANC).length===2&&fs.split(HZ_ANC).length===2&&fs.split(RF_ANC).length===2&&fs.split(M_ANC).length===2&&(fs=fs.replace(V_ANC,V_ANC+`
      vec3 col=vec3(0.);
      float hz=smoothstep(uHaze.x,uHaze.y,vDist),riverFog=0.;
      if(!(uRiverSurface>.5&&uF3W.x>.999&&uF2Water.x>.999&&uJourneyNight<.001)){`).replace(C_ANC,"col=montisChrome(").replace(HZ_ANC,"/* hz hoisted by OPT3 */").replace(RF_ANC,"riverFog=mix(").replace(M_ANC,M_ANC+`
      }`),state.opt3ChromeSkip=!0)}fs.split(VALLEY_GUARD).length===2&&(fs=fs.replace(VALLEY_GUARD,"if(uF2Water.x>.001&&uRiverSurface>.5&&uF3W.x<.999){"));const skipped=[];for(const[a,b]of SHORE_EDITS)fs.split(a).length===2?fs=fs.replace(a,()=>b):skipped.push(a.slice(0,40));fs=fs.replace(DITHER_ANCHOR,SUN+"      "+DITHER_ANCHOR);const U={uF3W:{value:new THREE.Vector4},uF3B:{value:new THREE.Vector4},uF3S:{value:new THREE.Vector4},uF3Sun:{value:new THREE.Vector4(0,.14,-1,0)},uF3Flow:{value:new THREE.Vector3},uF3SunCol:{value:new THREE.Color(1,1,1)},uF3Cap:{value:T.sun.cap},uF3L:{value:new THREE.Vector4}};Object.assign(seaMaterial.uniforms,U),seaMaterial.fragmentShader=fs,seaMaterial.needsUpdate=!0;const light=window.__FLOW2_CANYON_LIGHT__;light?.GLINT&&(state.glintWas=light.GLINT.strength,light.GLINT.strength=0);const sunCol=new THREE.Color,warm=new THREE.Color("#fff2df");let lastSun="",ran=!1;(function frame(){if(requestAnimationFrame(frame),O11C3&&ran&&canyonCovered())return;ran=!0;const L=CONFIG?.alpineLight,LF=window.__FLOW2_LIFT_FADE__,f0=LF?LF[0]:9.6,f1=LF?LF[1]:10.3,p=+journey?.progress,t=Number.isFinite(p)?Math.min(1,Math.max(0,(p-f0)/(f1-f0))):0;U.uF3W.value.set(T.amount*(1-t*t*(3-2*t)),T.chop,T.bend,T.mirror),U.uF3B.value.set(T.body,T.floor,T.streak,T.slant),U.uF3S.value.set(T.shore.foam,T.shore.shallow,T.shore.lift,T.shore.wall),U.uF3Flow.value.set(T.flow[0],T.flow[1],T.time);const az=(Number.isFinite(+L?.sunAzimuth)?+L.sunAzimuth:18)*Math.PI/180,el=T.sun.elevation*Math.PI/180;if(U.uF3Sun.value.set(Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el),T.sun.strength),U.uF3Cap.value=T.sun.cap,U.uF3L.value.set(T.faces,T.crests,T.sun.walls,0),L?.sunColor&&L.sunColor!==lastSun){lastSun=L.sunColor;try{sunCol.set(L.sunColor).lerp(warm,.35),U.uF3SunCol.value.copy(sunCol)}catch{}}})(),state.water=skipped.length?"on (shore lines not found: "+skipped.join(" | ")+")":"on",document.documentElement.dataset.flow2Valley3Water="on"}window.__FLOW2_VALLEY3_WATER__={tune:T,state,install};const prev=window.__FLOW2_CANYON_LIGHT__;window.__FLOW2_CANYON_LIGHT__={...prev||{},install(args){try{prev?.install?.(args)}finally{try{install(args||{})}catch(error){state.water="failed: "+(error?.message||error),console.warn("flow2 valley3 water skipped",error)}}}}})();
}catch(e){self.reportError?self.reportError(e):setTimeout(()=>{throw e})}
/* prototypes/index1-5-flow/flow2-valley3-rock.js */
try{
(()=>{if(document.documentElement.hasAttribute("data-phone-lite"))return;/* phones: the canyon is pictures */const Q=new URLSearchParams(location.search),O11C3=typeof document=="object"&&document.documentElement.hasAttribute("data-opt1211c")&&Q.get("opt1211c")!=="0"&&Q.get("o11c3")!=="0",O15_RIVER_STRATA=typeof document=="object"&&document.documentElement.hasAttribute("data-smooth")&&document.documentElement.hasAttribute("data-opt1215v")&&Q.get("opt1215v")!=="0"&&Q.get("o15canyon")!=="0"&&document.documentElement.hasAttribute("data-river-perf")&&Q.get("riverBake")!=="0"&&Q.get("riverBake")!=="sample"&&Q.get("riverRock")!=="0"&&Q.get("riverDetail")!=="0"&&Q.get("riverCompare")!=="1"&&!navigator.connection?.saveData,canyonCovered=()=>document.hidden||window.__FLOW2_COVER__===!0||window.__FLOW2_TEX_ENGINE__?.state?.covered===!0&&!window.__FLOW2_FOREST_ATLAS__?.override?.on,on=Q.has("v3rock")?Q.get("v3rock"):Q.get("v3");if(on==="0"||on!=="1"&&(window.__FLOW2_QUALITY__?.canyon||window.__FLOW2_QUALITY__)?.start==="low")return;const T={rock:((key,fallback)=>{const v=parseFloat(Q.get(key));return Number.isFinite(v)?v:fallback})("v3rockAmt",1),near:9,far:34,contrast:1.7,sat:.16,relief:1.15,joint:.42,lift:1.07,tame:.55,moss:.85,algae:1,flipG:1},ROOT=new URL("prototypes/index1-5-flow/assets/blender-valley/v2/tex/",document.baseURI),FILES={color:new URL("cliff_side-color-2k.webp",ROOT).href,normal:new URL("cliff_side-normal-2k.webp",ROOT).href};{const TT=document.documentElement.hasAttribute("data-flow2-opt")&&Q.get("bake")!=="0"?window.__FLOW2_TEX_TIER__:null;if(TT&&TT.tier!=="high"){const B=new URL("prototypes/index1-5-flow/assets/baked/",document.baseURI).href;FILES.color=TT.url(B+"cliff-color",2048,"webp",256),FILES.normal=TT.url(B+"cliff-normal",2048,"webp",256)}else if(TT&&document.documentElement.hasAttribute("data-rise-studio-pbr")&&Q.get("perf")!=="0"&&Q.get("optT")!=="0"&&Q.get("perfTiles")!=="full"&&(qq=>!!qq&&(qq.start==="medium"||qq.start==="low"))(window.__FLOW2_QUALITY__?.canyon||window.__FLOW2_QUALITY__)){const B=new URL("prototypes/index1-5-flow/assets/baked/",document.baseURI).href;FILES.color=B+"cliff-color-1024.webp",FILES.normal=B+"cliff-normal-1024.webp"}else if(TT&&document.documentElement.hasAttribute("data-opt1207")&&Q.get("o7C")!=="0"&&document.documentElement.getAttribute("data-rise-phone-canyon")==="on"){const B=new URL("prototypes/index1-5-flow/assets/baked/",document.baseURI).href;FILES.color=B+"cliff-color-1024.webp",FILES.normal=B+"cliff-normal-1024.webp",FILES.o7c=B}else if(O15_RIVER_STRATA){const B=new URL("prototypes/index1-5-flow/assets/baked/",document.baseURI).href;FILES.color=B+"cliff-color-512.webp",FILES.normal=B+"cliff-normal-512.webp",FILES.o15="512"}}const AN2=document.documentElement.hasAttribute("data-an-tex2")&&Q.get("anTex2")!=="0"&&!FILES.o7c&&!FILES.o15&&/cliff_side-color-2k\.webp$/.test(FILES.color)?Q.get("anTex2")==="u"?"an2u":"an2e":"";AN2&&(FILES.o7c=new URL("prototypes/index1-5-flow/assets/baked/",document.baseURI).href);const O7F_MEAN=[.21203339559330783,.09225898103389238,.03424833789166655],O7F=FILES.o7c&&Q.get("o7F")!=="0"?AN2?{px:2048,an2:AN2,color:FILES.o7c+"cliff-color-2048-"+AN2+".ktx2",normal:FILES.o7c+"cliff-normal-2048-"+AN2+".ktx2"}:(px=>({px,color:FILES.o7c+"cliff-color-"+px+"-o7f.ktx2",normal:FILES.o7c+"cliff-normal-"+px+"-o7f.ktx2"}))(+Q.get("o7Fpx")||512):null,state={rock:"not built yet",textures:"loading",programs:0,patches:{}};FILES.o15&&(state.o15RockTex=FILES.o15+" (boulders only; river-bake strata owns walls)");const U={uV3Rk:{value:[0,0,T.near,T.far]},uV3Rk2:{value:[T.contrast,T.sat,T.relief,T.joint]},uV3Rk3:{value:[T.moss,T.algae,1,T.flipG]},uV3Rk4:{value:[T.tame,0,0,0]},uV3Mean:{value:[1,1,1]},v3RockC:{value:null},v3RockN:{value:null}},srgb=c=>(c/=255,c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4)),bitmap=url=>fetch(url).then(r=>{if(!r.ok)throw new Error(r.status+" "+url);return r.blob()}).then(b=>createImageBitmap(b,{imageOrientation:"flipY",premultiplyAlpha:"none",colorSpaceConversion:"none"})),webpPictures=()=>Promise.all([bitmap(FILES.color),bitmap(FILES.normal)]).then(([color,normal])=>{try{const c=new OffscreenCanvas(32,32),g=c.getContext("2d");g.drawImage(color,0,0,32,32);const d=g.getImageData(0,0,32,32).data,m=[0,0,0];for(let i=0;i<d.length;i+=4)m[0]+=srgb(d[i]),m[1]+=srgb(d[i+1]),m[2]+=srgb(d[i+2]);U.uV3Mean.value=m.map(v=>Math.max(v/1024,.01))}catch{U.uV3Mean.value=[.32,.2,.1]}return state.textures="decoded",{color,normal}}).catch(error=>(state.textures="failed: "+(error?.message||error),null)),bytes=url=>fetch(url).then(r=>{if(!r.ok)throw new Error(r.status+" "+url);return r.arrayBuffer()}),pictures=O7F?Promise.all([bytes(O7F.color),bytes(O7F.normal)]).then(([color,normal])=>({ktx:{color,normal}})).catch(error=>(state.o7f="fallback: "+(error?.message||error),webpPictures())):webpPictures();O7F&&(state.o7f="loading "+O7F.px);function textures(THREE,renderer){const make=(image,color)=>{const t=new THREE.Texture(image);return t.wrapS=t.wrapT=THREE.RepeatWrapping,t.flipY=!1,t.generateMipmaps=!0,t.minFilter=THREE.LinearMipmapLinearFilter,t.magFilter=THREE.LinearFilter,t.colorSpace=color?THREE.SRGBColorSpace:THREE.NoColorSpace,t.anisotropy=Math.min(8,renderer?.capabilities?.getMaxAnisotropy?.()||4),t.needsUpdate=!0,t},ktx=async k=>{const K=o7fKtx2(renderer),[color,normal]=await Promise.all([K.parse(k.color,O7F.color,renderer),K.parse(k.normal,O7F.normal,renderer)]);for(const[t,srgb2]of[[color,!0],[normal,!1]])t.wrapS=t.wrapT=THREE.RepeatWrapping,t.flipY=!1,t.generateMipmaps=!1,t.minFilter=THREE.LinearMipmapLinearFilter,t.magFilter=THREE.LinearFilter,t.colorSpace=srgb2?THREE.SRGBColorSpace:THREE.NoColorSpace,t.anisotropy=Math.min(8,renderer?.capabilities?.getMaxAnisotropy?.()||4),t.needsUpdate=!0;return O7F_MEAN&&(U.uV3Mean.value=O7F_MEAN.slice()),U.uV3Rk4.value[3]=O7F.an2?0:1,state.o7f="on "+O7F.px+(O7F.an2?" "+O7F.an2:""),{color,normal}};pictures.then(async p=>{if(!p)return;let made=null;if(p.ktx)try{made=await ktx(p.ktx)}catch(error){if(state.o7f="fallback: "+(error?.message||error),p=await webpPictures(),!p)return}const color=made?made.color:make(p.color,!0),normal=made?made.normal:make(p.normal,!1);U.v3RockC.value=color,U.v3RockN.value=normal,requestAnimationFrame(()=>{try{renderer?.initTexture?.(color)}catch{}requestAnimationFrame(()=>{try{renderer?.initTexture?.(normal)}catch{}requestAnimationFrame(()=>{U.uV3Rk.value[1]=1,state.textures="on"})})})})}const OPT3_V3R=document.documentElement.hasAttribute("data-rise-opt3")&&Q.get("opt3")!=="0",ANCHOR="      vec3 rockVar=vec3(1.);   // water streaks / varnish",GLSL=OPT3_V3R?`
      /* flow2 valley v3 rock (flow2-valley3-rock.js, OPT3 lossless textureGrad sparse fetch): skips near/far/axis/shelf taps when weight < 0.002 */
      float v3On=clamp(uV3Rk.x*uV3Rk3.z,0.,1.);
      float v3Tame=0.,v3Ledge=0.,v3Crev=0.,v3Side=1.-smoothstep(.55,.86,N0.y);
      if(v3On*uV3Rk.y>.001){
        float v3K=v3On*v3Side*(1.-smoothstep(3.,9.,foot));
        float wT=v3On*(1.-v3Side)*(1.-smoothstep(3.,6.5,P.y))*(1.-smoothstep(3.,9.,foot));
        float v3Dip=P.y+dot(P.xz,vec2(.085,-.06))+(aNoise(P.xz*.016+vec2(2.7,9.1))-.5)*16.+(aNoise(P.xz*.06+vec2(6.3,1.2))-.5)*3.;
        float s1=uV3Rk.z,s2=uV3Rk.w;
        vec2 v3a1=vec2(P.z,v3Dip)/s1,v3b1=vec2(P.x,v3Dip)/s1+vec2(.37,.61);
        mat2 v3R=mat2(.96,.28,-.28,.96);
        vec2 v3a2=v3R*vec2(P.z,v3Dip*1.15)/s2+vec2(.13,.42),v3b2=v3R*vec2(P.x,v3Dip*1.15)/s2+vec2(.71,.19);
        vec2 v3a1x=dFdx(v3a1),v3a1y=dFdy(v3a1),v3b1x=dFdx(v3b1),v3b1y=dFdy(v3b1);
        vec2 v3a2x=dFdx(v3a2),v3a2y=dFdy(v3a2),v3b2x=dFdx(v3b2),v3b2y=dFdy(v3b2);
        vec2 v3tuv=mat2(.8,.6,-.6,.8)*P.xz/(s1*.8)+vec2(.29,.83);
        vec2 v3tux=dFdx(v3tuv),v3tuy=dFdy(v3tuv);
        vec3 v3M=vec3(uV3Mean);
        float v3WetB=1.-smoothstep(.6,4.5,P.y);
        float con=uV3Rk2.x*(1.+.35*v3WetB);
        if(v3K>.002||uV3Rk4.y>.5){
          float v3Wx=W.x/max(W.x+W.z,1e-4),v3Wz=1.-v3Wx;
          float fN=1.-smoothstep(s1*.01,s1*.035,foot),fF=1.-smoothstep(s2*.006,s2*.02,foot);
          vec3 cN=vec3(1.),cF=vec3(1.);
          if(fN>.002||uV3Rk4.y>.5){
            vec3 rawN=(v3Wx>.002?textureGrad(v3RockC,v3a1,v3a1x,v3a1y).rgb*v3Wx:vec3(0.))+(v3Wz>.002?textureGrad(v3RockC,v3b1,v3b1x,v3b1y).rgb*v3Wz:vec3(0.));
            cN=rawN/v3M;
          }
          if(fF>.002||uV3Rk4.y>.5){
            vec3 rawF=(v3Wx>.002?textureGrad(v3RockC,v3a2,v3a2x,v3a2y).rgb*v3Wx:vec3(0.))+(v3Wz>.002?textureGrad(v3RockC,v3b2,v3b2x,v3b2y).rgb*v3Wz:vec3(0.));
            cF=rawF/v3M;
          }
          float lN=max(aLuma(cN),.02),lF=max(aLuma(cF),.02);
          float t=clamp(pow(clamp(lN,.25,2.6),.78*fN*con)*pow(clamp(lF,.3,2.2),.7*fF*con),.3,1.75);
          vec3 ch=mix(vec3(1.),mix(cF/lF,cN/lN,fN),uV3Rk2.y);
          rock*=mix(vec3(1.),t*ch*uV3Rk4.z,v3K);
          if(uV3Rk4.y>1.5)rock=textureGrad(v3RockC,v3a1,v3a1x,v3a1y).rgb;else if(uV3Rk4.y>.5)rock=vec3(.2)*t*ch*mix(.3,1.,v3K);
          vec3 dN=vec3(0.),dF=vec3(0.);
          if(fN>.002){
            vec3 nN1=v3Wx>.002?textureGrad(v3RockN,v3a1,v3a1x,v3a1y).xyz*2.-1.:vec3(0.,0.,1.);
            vec3 nN2=v3Wz>.002?textureGrad(v3RockN,v3b1,v3b1x,v3b1y).xyz*2.-1.:vec3(0.,0.,1.);
            nN1.y*=uV3Rk3.w;nN2.y*=uV3Rk3.w;
            dN=vec3(0.,nN1.y,nN1.x)*v3Wx+vec3(nN2.x,nN2.y,0.)*v3Wz;
          }
          if(fF>.002){
            vec3 nF1=v3Wx>.002?textureGrad(v3RockN,v3a2,v3a2x,v3a2y).xyz*2.-1.:vec3(0.,0.,1.);
            vec3 nF2=v3Wz>.002?textureGrad(v3RockN,v3b2,v3b2x,v3b2y).xyz*2.-1.:vec3(0.,0.,1.);
            nF1.y*=uV3Rk3.w;nF2.y*=uV3Rk3.w;
            nF1.xy=transpose(v3R)*nF1.xy;nF2.xy=transpose(v3R)*nF2.xy;
            dF=vec3(0.,nF1.y,nF1.x)*v3Wx+vec3(nF2.x,nF2.y,0.)*v3Wz;
          }
          vec3 v3d=(dN*fN+dF*.75*fF)*uV3Rk2.z*v3K*(1.-.6*v3WetB);
          Nr=normalize(Nr+v3d-Nr*dot(Nr,v3d));
          v3Ledge=smoothstep(.12,.42,mix(dF.y,dN.y,fN))*v3K;
          v3Crev=smoothstep(.8,.5,mix(lF,lN,fN))*v3K;
          v3Tame=uV3Rk4.x*v3K*max(fN,fF*.8);
        }
        if(wT>.002){
          float fT=1.-smoothstep(s1*.008,s1*.03,foot);
          if(fT>.002){
            float lT=max(aLuma(textureGrad(v3RockC,v3tuv,v3tux,v3tuy).rgb/v3M),.02);
            rock*=mix(1.,clamp(pow(clamp(lT,.25,2.6),.85*con*fT),.3,1.75),wT);
          }
        }
        if(P.y<2.8){
          float v3Alg=(1.-smoothstep(.2,1.6,P.y+(aNoise(P.xz*.7+vec2(3.1,8.2))-.5)*.8))*smoothstep(.35,.6,aNoise(P.xz*.21+vec2(1.4,6.6)));
          rock*=mix(vec3(1.),vec3(.84,.95,.9),v3Alg*uV3Rk3.y*v3On*.7);
        }
      }
`:`
      /* flow2 valley v3 rock (flow2-valley3-rock.js): photographed bedded stone on the canyon walls */
      float v3On=clamp(uV3Rk.x*uV3Rk3.z,0.,1.);
      float v3Tame=0.,v3Ledge=0.,v3Crev=0.,v3Side=1.-smoothstep(.55,.86,N0.y);
      if(v3On*uV3Rk.y>.001){
        float v3K=v3On*v3Side*(1.-smoothstep(3.,9.,foot));          /* walls, from the river; nothing of it from the air */
        {   /* (no per-pixel branch around the texture reads: their mip choice needs neighbours) */
          /* the beds' height (the same dip as flow2-valley-real.js) is the photograph's up; the two side projections */
          float v3Dip=P.y+dot(P.xz,vec2(.085,-.06))+(aNoise(P.xz*.016+vec2(2.7,9.1))-.5)*16.+(aNoise(P.xz*.06+vec2(6.3,1.2))-.5)*3.;
          float v3Wx=W.x/max(W.x+W.z,1e-4);
          float s1=uV3Rk.z,s2=uV3Rk.w;
          vec2 v3a1=vec2(P.z,v3Dip)/s1,v3b1=vec2(P.x,v3Dip)/s1+vec2(.37,.61);
          mat2 v3R=mat2(.96,.28,-.28,.96);
          vec2 v3a2=v3R*vec2(P.z,v3Dip*1.15)/s2+vec2(.13,.42),v3b2=v3R*vec2(P.x,v3Dip*1.15)/s2+vec2(.71,.19);
          float fN=1.-smoothstep(s1*.01,s1*.035,foot),fF=1.-smoothstep(s2*.006,s2*.02,foot);
          vec3 v3M=vec3(uV3Mean);
          vec3 cN=(texture2D(v3RockC,v3a1).rgb*v3Wx+texture2D(v3RockC,v3b1).rgb*(1.-v3Wx))/v3M;
          vec3 cF=(texture2D(v3RockC,v3a2).rgb*v3Wx+texture2D(v3RockC,v3b2).rgb*(1.-v3Wx))/v3M;
          float lN=max(aLuma(cN),.02),lF=max(aLuma(cF),.02);
          /* the wet foot shows its grain darker and stronger */
          float v3WetB=1.-smoothstep(.6,4.5,P.y);
          float con=uV3Rk2.x*(1.+.35*v3WetB);
          float t=clamp(pow(clamp(lN,.25,2.6),.78*fN*con)*pow(clamp(lF,.3,2.2),.7*fF*con),.3,1.75);
          vec3 ch=mix(vec3(1.),mix(cF/lF,cN/lN,fN),uV3Rk2.y);
          rock*=mix(vec3(1.),t*ch*uV3Rk4.z,v3K);   /* (lift: the white chips and pale flute ribs it removes had brightened the walls) */
          /* the low shelves at the river (flat rock the wall steps down to): the same stone seen from above */
          float wT=v3On*(1.-v3Side)*(1.-smoothstep(3.,6.5,P.y))*(1.-smoothstep(3.,9.,foot));
          float lT=max(aLuma(texture2D(v3RockC,mat2(.8,.6,-.6,.8)*P.xz/(s1*.8)+vec2(.29,.83)).rgb/v3M),.02);
          rock*=mix(1.,clamp(pow(clamp(lT,.25,2.6),.85*con*(1.-smoothstep(s1*.008,s1*.03,foot))),.3,1.75),wT);
          if(uV3Rk4.y>1.5)rock=texture2D(v3RockC,v3a1).rgb;else if(uV3Rk4.y>.5)rock=vec3(.2)*t*ch*mix(.3,1.,v3K);   /* debug: 2 = the raw photograph, 1 = what is kept of it */
          /* its relief: the ledges catch the sky, the undercuts hold shade */
          vec3 nN1=texture2D(v3RockN,v3a1).xyz*2.-1.,nN2=texture2D(v3RockN,v3b1).xyz*2.-1.;
          vec3 nF1=texture2D(v3RockN,v3a2).xyz*2.-1.,nF2=texture2D(v3RockN,v3b2).xyz*2.-1.;
          nN1.y*=uV3Rk3.w;nN2.y*=uV3Rk3.w;nF1.y*=uV3Rk3.w;nF2.y*=uV3Rk3.w;
          nF1.xy=transpose(v3R)*nF1.xy;nF2.xy=transpose(v3R)*nF2.xy;
          vec3 dN=vec3(0.,nN1.y,nN1.x)*v3Wx+vec3(nN2.x,nN2.y,0.)*(1.-v3Wx);
          vec3 dF=vec3(0.,nF1.y,nF1.x)*v3Wx+vec3(nF2.x,nF2.y,0.)*(1.-v3Wx);
          vec3 v3d=(dN*fN+dF*.75*fF)*uV3Rk2.z*v3K*(1.-.6*v3WetB);   /* calmer where the stone is wet (its sheen must not sparkle) */
          Nr=normalize(Nr+v3d-Nr*dot(Nr,v3d));
          /* where plants can sit on a wall: the photograph's shelves (relief turned up) and its dark cracks */
          v3Ledge=smoothstep(.12,.42,mix(dF.y,dN.y,fN))*v3K;
          v3Crev=smoothstep(.8,.5,mix(lF,lN,fN))*v3K;
          v3Tame=uV3Rk4.x*v3K*max(fN,fF*.8);
          /* a faint cool film of algae where the river laps */
          float v3Alg=(1.-smoothstep(.2,1.6,P.y+(aNoise(P.xz*.7+vec2(3.1,8.2))-.5)*.8))*smoothstep(.35,.6,aNoise(P.xz*.21+vec2(1.4,6.6)));
          rock*=mix(vec3(1.),vec3(.84,.95,.9),v3Alg*uV3Rk3.y*v3On*.7);
        }
      }
`,EDITS=[["joint","          Nr=normalize(Nr+jp*jk*2.2);","          Nr=normalize(Nr+jp*jk*2.2*mix(1.,uV3Rk2.w,v3On));   /* flow2 valley v3: the joint panels tilt less (no white chips) */"],["flute","        float fl=uRockFlute*jm*wallK;","        float fl=uRockFlute*jm*wallK*(1.-v3Tame);   /* flow2 valley v3: the photograph carries the detail here */"],["stain","        float sk=uRockStain*jm*(1.-smoothstep(.5,.8,N0.y))*(1.-smoothstep(.5,2.2,foot));","        float sk=uRockStain*jm*(1.-smoothstep(.5,.8,N0.y))*(1.-smoothstep(.5,2.2,foot))*(1.-v3Tame*.6);"],["plants","      vec3 col=mix(rock*rockVar,scree,screeM);",`      if(v3On*uV3Rk.y>.001){   /* flow2 valley v3: on a wall, turf and moss keep to the ledges and cracks */
        float v3g=clamp(v3Ledge*1.4+v3Crev*.7,0.,1.),v3w=uV3Rk3.x*v3Side*step(.001,v3Ledge+v3Crev+v3Tame);
        grassM*=mix(1.,.15+.85*v3g,v3w);mossM*=mix(1.,.3+.7*v3g,v3w);
      }
      vec3 col=mix(rock*rockVar,scree,screeM);`]],count=(s,a)=>s.split(a).length-1,SV_RELIEF=document.documentElement.hasAttribute("data-sv")&&Q.get("svRelief")!=="0"&&!!window.__FLOW2_FINE_JOURNEY__&&Q.get("riverBake")!=="0"&&Q.get("riverBake")!=="sample"&&Q.get("riverDetail")!=="0"&&Q.get("riverCompare")!=="1"&&!navigator.connection?.saveData,bankRelief=document.documentElement.hasAttribute("data-river-perf")&&Q.get("riverRock")!=="0"&&!O15_RIVER_STRATA&&!SV_RELIEF;SV_RELIEF&&document.documentElement.hasAttribute("data-river-perf")&&(state.relief="skipped (svRelief: river-bake active)"),O15_RIVER_STRATA&&(state.relief="skipped (o15canyon: river-bake active)");function shareRelief(shader){const f=shader.fragmentShader,v=shader.vertexShader,noise=f.match(/float aH\(vec2 p\)\{[^}]*\}\s*vec2 aH2\(vec2 p\)\{[^}]*\}/),kernel=f.match(/vec3 aGully\(vec2 p,vec2 dir\)\{[\s\S]*?return va\/wt;\s*\}/),disp="tWorld+=tNormal*bd.w;tNormal=bd.xyz;",loop="for(int o=0;o<GO;o++){";if(!noise||!kernel||!v.includes(disp)||!v.includes("void main() {")||!f.includes(loop)||!f.includes("#define ALP_OPT3")||v.includes("aGully("))return;const varying=`varying vec3 vBankGully;
`;shader.riverGroundSource=f;const hash=v.includes("vec2 aH2(")?"":noise[0];shader.vertexShader=v.replace("void main() {",varying+`uniform float uGully;
`+hash+`
`+kernel[0]+`
void main() {`).replace(disp,disp+`
        vec2 slope = -tNormal.xz / max(tNormal.y, .18);
        float depthG = .19 * uGully * smoothstep(.10, .55, length(slope));
        vBankGully = vec3(0.);
        if (depthG > .0001) {
          vec2 dirG = normalize(slope + vec2(1e-5, 0.));
          vec3 big = aGully(tWorld.xz / 290., vec2(dirG.y, -dirG.x));
          dirG = normalize(slope + big.yz * (1.1 * depthG) + vec2(1e-5, 0.));
          vec3 mid = aGully(tWorld.xz / (290. * .41) + 7.31, vec2(dirG.y, -dirG.x));
          vBankGully = (big + .55 * mid) * vec3(1., depthG, depthG);
        }`),shader.fragmentShader=varying+f.replace(loop,`
        gullyH = vBankGully.x;
        gullyD = vBankGully.yz;
        g += gullyD * 1.1;
        ampSum = 1.55; amp = .55 * .55; L *= .41 * .41;
        for(int o=2;o<GO;o++){`),state.relief="vertex-2"}function stone(built,THREE,renderer){if(!built?.scene){state.rock="no canyon handed over";return}textures(THREE,renderer);const seen=new Set;built.scene.traverse(object=>{for(const material of[].concat(object.material||[])){if(!material?.userData?.alpineTerrain||seen.has(material)||typeof material.onBeforeCompile!="function")continue;seen.add(material);const compile=material.onBeforeCompile,key=material.customProgramCacheKey;material.onBeforeCompile=function(shader,renderer2){compile.call(this,shader,renderer2);let f=shader.fragmentShader;if(!(!f.includes(`#define ALP_BANK
`)||f.includes(`#define ALP_LITE
`)||f.includes("uV3Rk"))){if(count(f,ANCHOR)!==1||!f.includes("void main() {")){state.rock="the wall shader has changed: left as it was";return}f=f.replace("void main() {",`uniform vec4 uV3Rk,uV3Rk2,uV3Rk3,uV3Rk4;uniform vec3 uV3Mean;uniform sampler2D v3RockC,v3RockN;
`+(O7F?`vec3 v3Nm(vec4 t){return vec3(t.r,mix(t.g,t.a,uV3Rk4.w),t.b)*2.-1.;}   /* OPT 12-07 F: w = 1 for the KTX2 normal-mode map (RGB = X, A = Y); w = 0 = .xyz exactly */
`:"")+"void main() {").replace(ANCHOR,(O7F?GLSL.replace(/(texture(?:Grad|2D)\(v3RockN,[^)]*\))\.xyz\*2\.-1\./g,"v3Nm($1)"):GLSL)+ANCHOR);for(const[name,a,b]of EDITS){const n=count(f,a);state.patches[name]=n===1?"on":"skipped ("+n+")",n===1&&(f=f.replace(a,b))}shader.fragmentShader=f,bankRelief&&shareRelief(shader);for(const k of Object.keys(U))shader.uniforms[k]=U[k];state.programs++,state.rock="on"}},material.customProgramCacheKey=function(){return(key?key.call(this):"")+"|flow2-valley3-rock-1"+(bankRelief?"-bank2":"")+(OPT3_V3R?"-opt3":"")+(O7F?"-o7f":"")},material.needsUpdate=!0}}),state.rock==="not built yet"&&(state.rock=seen.size?"waiting for the walls to be drawn":"no terrain material found");const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};let ran=!1;(function frame(){if(requestAnimationFrame(frame),O11C3&&ran&&canyonCovered())return;ran=!0;const a=U.uV3Rk.value,b=U.uV3Rk2.value,c=U.uV3Rk3.value,d=U.uV3Rk4.value,p=window.__MONTIS_STUDY__?.journey?.progress??0;a[0]=T.rock,a[2]=T.near,a[3]=T.far,b[0]=T.contrast,b[1]=T.sat,b[2]=T.relief,b[3]=T.joint;const LF=window.__FLOW2_LIFT_FADE__;c[0]=T.moss,c[1]=T.algae,c[2]=1-smooth(LF?LF[0]:9.7,LF?LF[1]:10.7,p),c[3]=T.flipG,d[0]=T.tame,d[1]=+T.debug||0,d[2]=T.lift})()}function o7fKtx2(renderer){if(window.__O7F_KTX2__)return window.__O7F_KTX2__;const st={loader:"none",files:[],formats:{},bytesGPU:0,fallback:0,disposed:0};let pending=null,jobs=0,timer=0;const get=rend=>pending||=import("three/addons/loaders/KTX2Loader.js").then(m=>{const l=new m.KTX2Loader().setTranscoderPath("./vendor/three@0.170.0/examples/jsm/libs/basis/").setWorkerLimit(1).detectSupport(rend),c=l.workerConfig||{};if(new URLSearchParams(location.search).get("o7Ffmt")==="rgba")for(const k of Object.keys(c))/Supported$/.test(k)&&(c[k]=!1);else if(!(c.astcSupported||c.bptcSupported||c.etc2Supported))throw new Error("no ASTC / BC7 / ETC2 on this GPU");return st.loader="ready",l});return window.__O7F_KTX2__={state:st,async parse(buffer,name,rend){jobs++,clearTimeout(timer);try{const l=await get(rend||renderer),t=await new Promise((resolve,reject)=>l.parse(buffer,resolve,reject));if(!t||!t.isCompressedTexture||!(t.mipmaps&&t.mipmaps.length>1))throw t?.dispose?.(),new Error("not a compressed picture with mip-maps");st.files.push(String(name).split("/").pop()),st.formats[t.format]=(st.formats[t.format]||0)+1;for(const level of t.mipmaps)st.bytesGPU+=level.data?level.data.byteLength:0;return t}finally{--jobs===0&&(timer=setTimeout(()=>{const p=pending;pending=null,st.loader="disposed",st.disposed++,p?.then(l=>l.dispose()).catch(()=>{})},4e3))}}}}const host=window.__FLOW2_FINE_JOURNEY__||={},before=host.canyon;host.canyon=function(handles={}){try{before?.call(this,handles)}finally{if(handles.lite)state.rock="not on the lighter drawing";else try{stone(handles.canyon,handles.THREE,handles.renderer)}catch(error){state.rock="failed: "+(error?.message||error),console.warn("flow2 valley v3 rock: the walls keep their look",error)}}},window.__FLOW2_VALLEY3_ROCK__={tune:T,state,uniforms:U}})();
}catch(e){self.reportError?self.reportError(e):setTimeout(()=>{throw e})}
/* prototypes/index1-5-flow/flow2-valley3-far.js */
try{
(()=>{const Q=new URLSearchParams(location.search),on=Q.has("v3far")?Q.get("v3far"):Q.get("v3");if(on==="0"||on!=="1"&&(window.__FLOW2_QUALITY__?.canyon||window.__FLOW2_QUALITY__)?.start==="low")return;const num=(key,fallback)=>{const v=parseFloat(Q.get(key));return Number.isFinite(v)?v:fallback},T={amount:num("v3farAmount",1),air:Q.get("v3farAir")==="0"?0:1,haze:{strength:num("v3farHaze",.3),height:num("v3farHazeH",50),floor:num("v3farHazeFloor",0),contrast:num("v3farContrast",1)},curve:{on:Q.get("v3farCurve")==="0"?0:1,c:num("v3farC",.55),k:num("v3farK",1.2)},mesh:Q.get("v3farMesh")==="1"?1:0,relief:num("v3farRelief",1),sky:Q.get("v3farSky")==="0"?0:1,h13:document.documentElement.hasAttribute("data-h13")&&Q.get("h13cirrus")!=="0",cirrus:num("v3farCirrus",.45),cirrusScale:num("v3farCirrusScale",.6)},state={air:"waiting for the canyon",sky:"waiting for the canyon",weight:0},smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)},mix=(a,b,t)=>a+(b-a)*t,weight=()=>{const j=window.__MONTIS_STUDY__?.journey;if(!j)return 0;const LF=window.__FLOW2_LIFT_FADE__;return 1-smooth(LF?LF[0]:9.7,LF?LF[1]:10.5,j.progress)},SKY_ANCHOR="  // Sun: disc, two-scale halo",SKY_GLSL=`  // flow2 valley3 far (flow2-valley3-far.js): high thin cloud, where the sky shows between the canyon walls
  if(uF2Far.x>.001&&y>.04){
    vec2 cq=d.xz/(y+.14)*uF2Far.y;
    cq=mat2(.93,-.37,.37,.93)*cq+vec2(uTime*.00022*uDrift,uTime*.00006*uDrift);
    float cn1=texture2D(uNoise,cq*vec2(.42,2.3)+vec2(.13,.71)).r;
    ${T.h13?/* H13 cirrus: the second read is bent by the first, so the cloud has fibres instead of brush strokes */"float cn2=texture2D(uNoise,cq*vec2(1.9,4.6)+vec2(.57,.29)+(cn1-.5)*vec2(.28,.48)).r;":"float cn2=texture2D(uNoise,cq*vec2(1.3,6.2)+vec2(.57,.29)).r;"}
    float cn3=texture2D(uNoise,cq*.16+vec2(.41,.07)).r;
    float cs=smoothstep(.48,.86,cn1*.68+cn2*.32)*smoothstep(.34,.72,cn3);
    cs*=smoothstep(.04,.2,y)*(1.-smoothstep(.8,.99,y));
    vec3 ccol=mix(col,mix(uCloudLit,horizon,.35),.62)+uSunCol*pow(max(mu,0.),7.)*.22*uSunEnergy;
    col=mix(col,ccol,clamp(cs*uF2Far.x,0.,.6));
  }
`;function skyCloud(built,THREE){const A=built?.alpineAtmosphere,m=A?.sky;if(!m||!m.isShaderMaterial){state.sky="no sky dome handed over";return}if(!m.fragmentShader.includes(SKY_ANCHOR)||!m.fragmentShader.includes("uniform sampler2D uNoise;")){state.sky="the sky shader has changed: left as it was";return}m.fragmentShader.includes("uF2Far")||(m.uniforms.uF2Far={value:new THREE.Vector4(0,0,0,0)},m.fragmentShader=m.fragmentShader.replace("uniform sampler2D uNoise;",`uniform sampler2D uNoise;
uniform vec4 uF2Far;`).replace(SKY_ANCHOR,SKY_GLSL+SKY_ANCHOR),m.needsUpdate=!0,state.sky="on")}const FOG_PARS="uniform vec4 uAlpHaze;",FOG_ANCHOR="    vec3 alpRay = vAlpWorld - cameraPosition;",FOG_GLSL=`    #ifdef FOG_EXP2
      alpDist = mix(alpDist, 1.0 - exp(-pow(max(fogDensity * vFogDepth * uF2FarFog.y, 0.), uF2FarFog.z)), uF2FarFog.x);   /* flow2-valley3-far.js */
    #endif
`,MESH_ANCHOR="      alpN=normalize(mix(Nf,Nsn,snowM));",MESH_GLSL=`
      #if defined(ALP_MESH) && !defined(ALP_LITE)
      if(uF2FarFog.w>.001){
        float f3k=uF2FarFog.w*smoothstep(120.,320.,camD);
        if(f3k>.001){
          vec3 f3w=aTriW(N0);
          float f3a=1.-smoothstep(3.8,9.5,foot),f3b=1.-smoothstep(1.4,3.5,foot);
          vec3 f3p=P/38.;
          float f3h=((1.-abs(aNoise(f3p.zy+vec2(3.1,.7))*2.-1.))*f3w.x+(1.-abs(aNoise(f3p.xz+vec2(.4,5.2))*2.-1.))*f3w.y+(1.-abs(aNoise(f3p.xy+vec2(7.3,2.9))*2.-1.))*f3w.z)*22.*f3a;
          f3p=P/14.;
          f3h+=((1.-abs(aNoise(f3p.zy+vec2(1.7,8.3))*2.-1.))*f3w.x+(1.-abs(aNoise(f3p.xz+vec2(6.6,.2))*2.-1.))*f3w.y+(1.-abs(aNoise(f3p.xy+vec2(2.2,4.4))*2.-1.))*f3w.z)*7.*f3b;
          vec3 f3Px=dFdx(P),f3Py=dFdy(P);float f3Hx=dFdx(f3h),f3Hy=dFdy(f3h);
          vec3 f3R1=cross(f3Py,alpN),f3R2=cross(alpN,f3Px);float f3Det=dot(f3Px,f3R1);
          vec3 f3G=sign(f3Det)*(f3Hx*f3R1+f3Hy*f3R2);
          f3G*=min(1.,1.5*abs(f3Det)/max(length(f3G),1e-6));
          alpN=normalize(mix(alpN,normalize(abs(f3Det)*alpN-f3G),f3k));
        }
      }
      #endif
`,fogU={uF2FarFog:{value:null}};function fogCurve(built,A,THREE){fogU.uF2FarFog.value=new THREE.Vector4(0,T.curve.c,T.curve.k,0);let n=0;for(const material of A.hazed||[]){if(!material||typeof material.onBeforeCompile!="function"||material.userData.f2Far)continue;const compile=material.onBeforeCompile,key=material.customProgramCacheKey;material.onBeforeCompile=function(shader,renderer){compile.call(this,shader,renderer);let f=shader.fragmentShader;f.includes("uF2FarFog")||!f.includes(FOG_PARS)||!f.includes(FOG_ANCHOR)||(f=f.replace(FOG_PARS,FOG_PARS+`
uniform vec4 uF2FarFog;`).replace(FOG_ANCHOR,FOG_GLSL+FOG_ANCHOR),T.mesh&&f.includes(`#define ALP_MESH
`)&&!f.includes(`#define ALP_LITE
`)&&f.includes(MESH_ANCHOR)&&(f=f.replace(MESH_ANCHOR,MESH_ANCHOR+MESH_GLSL),state.mesh="on"),shader.fragmentShader=f,shader.uniforms.uF2FarFog=fogU.uF2FarFog,state.programs=(state.programs||0)+1)},material.customProgramCacheKey=function(){return(key?key.call(this):"")+"|flow2-valley3-far-1"},material.userData.f2Far=!0,material.needsUpdate=!0,n++}state.curve=n?`on (${n} materials)`:"no hazed materials"}function air(built,THREE){const A=built?.alpineAtmosphere;if(!A?.hazeUniforms?.uAlpHaze||typeof A.update!="function"){state.air="no haze on this page";return}T.air&&fogCurve(built,A,THREE);const H=A.hazeUniforms.uAlpHaze.value,sky=A.sky?.uniforms?.uF2Far?.value,F=fogU.uF2FarFog,update=A.update;A.update=function(){const r=update.apply(this,arguments);try{const w=weight()*Math.min(1,Math.max(0,T.amount));state.weight=+w.toFixed(3);const wa=w*T.air;F.value&&(F.value.x=wa*T.curve.on,F.value.y=T.curve.c,F.value.z=T.curve.k,F.value.w=wa*T.relief),wa>0&&(H.x=mix(H.x,T.haze.strength,wa),H.y=mix(H.y,T.haze.height,wa),H.z=mix(H.z,T.haze.floor,wa),H.w=mix(H.w,T.haze.contrast,wa)),sky&&(sky.x=T.cirrus*w*T.sky,sky.y=T.cirrusScale)}catch(error){state.air="failed: "+(error?.message||error)}return r},state.air=T.air?"on":"off (?v3farAir=0)"}const host=window.__FLOW2_FINE_JOURNEY__||={},before=host.canyon;host.canyon=function(handles={}){try{before?.call(this,handles)}finally{if(handles.lite)state.air=state.sky="not on the lighter drawing";else{try{T.sky?skyCloud(handles.canyon,handles.THREE||window.THREE):state.sky="off (?v3farSky=0)"}catch(error){state.sky="failed: "+(error?.message||error),console.warn("flow2 valley3 far: the sky keeps its own look",error)}try{air(handles.canyon,handles.THREE||window.THREE)}catch(error){state.air="failed: "+(error?.message||error),console.warn("flow2 valley3 far: the air keeps its own look",error)}}}},window.__FLOW2_VALLEY3_FAR__={tune:T,state}})();
}catch(e){self.reportError?self.reportError(e):setTimeout(()=>{throw e})}
/* prototypes/index1-5-flow/flow2-valley4.js */
try{
(()=>{"use strict";if(document.documentElement.hasAttribute("data-phone-lite"))return;/* phones: the canyon is pictures */const Q=new URLSearchParams(location.search),O11C3=typeof document=="object"&&document.documentElement.hasAttribute("data-opt1211c")&&Q.get("opt1211c")!=="0"&&Q.get("o11c3")!=="0",canyonCovered=()=>document.hidden||window.__FLOW2_COVER__===!0||window.__FLOW2_TEX_ENGINE__?.state?.covered===!0&&!window.__FLOW2_FOREST_ATLAS__?.override?.on,option=Q.get("v4"),low=option!=="1"&&(window.__FLOW2_QUALITY__?.canyon||window.__FLOW2_QUALITY__)?.start==="low",riverOnly=low&&document.documentElement.hasAttribute("data-rise-studio-pbr");if(option==="0"||low&&!riverOnly)return;const num=(key,fallback)=>{const v=parseFloat(Q.get(key));return Number.isFinite(v)?v:fallback},part=key=>Q.get(key)!=="0",T={amount:num("v4amt",1),water:{on:part("v4water"),ripple:.13,mid:.1,calm:.28,lee:.8,ease:.45,tiles:[6.5,1.7,23],time:.8,crest:.5},shore:{on:part("v4shore"),see:1.2,perMetre:.42,bed:[.07,.085,.105],cobble:1,tint:.5,lap:.55,foam:.85},rock:{on:part("v4rock"),relief:1.3,side:1.8,slivers:1,matte:1,foot:{on:1,tile:4.5,contrast:2,tone:1,relief:1.8,riser:.82,tread:1.12,top:8.5},stones:1,stoneTile:4.6,stoneContrast:2.1,stoneRelief:1.7},air:{on:part("v4air"),river:2e-4},theirs:{water:{"shore.shallow":1,"shore.wall":1,body:.56},far:{"haze.strength":.4}}},state={water:"not built yet",rock:"not built yet",ripple:"loading",programs:0,patches:{}};if(window.__FLOW2_VALLEY4__={tune:T,state},innerWidth<760&&!document.documentElement.hasAttribute("data-flow2-phone-full")){state.water=state.rock="small screen: off";return}const still=matchMedia("(prefers-reduced-motion: reduce)");let RIPPLE=new URL("prototypes/index1-5-flow/assets/valley4/ripple-512.webp",document.baseURI).href;{const TT=document.documentElement.hasAttribute("data-flow2-opt")&&Q.get("bake")!=="0"?window.__FLOW2_TEX_TIER__:null;TT&&TT.tier!=="high"&&(RIPPLE=TT.url(new URL("prototypes/index1-5-flow/assets/baked/v4-ripple",document.baseURI).href,512,"webp",128))}let rippleBitmap=null,rippleFade=0,rippleAt=0;const ripplePicture=fetch(RIPPLE).then(r=>{if(!r.ok)throw new Error(r.status+" "+RIPPLE);return r.blob()}).then(b=>createImageBitmap(b,{imageOrientation:"none",premultiplyAlpha:"none",colorSpaceConversion:"none"})).then(bitmap=>(rippleBitmap=bitmap,state.ripple="decoded",bitmap)).catch(error=>(state.ripple="failed: "+(error?.message||error),null)),ctx={THREE:null,renderer:null,journey:null,CONFIG:null,sea:null},UW={uV4Rip:{value:null},uV4W:{value:[0,T.water.ripple,T.water.calm,T.water.mid]},uV4W2:{value:[T.water.tiles[0],T.water.tiles[1],T.water.tiles[2],T.water.time]},uV4W3:{value:[T.water.lee,T.water.ease,T.water.crest,0]},uV4S:{value:[0,T.shore.see,T.shore.lap,T.shore.perMetre]},uV4S2:{value:[T.shore.tint,0,T.shore.cobble,0]},uV4Bed:{value:[0,0,0]},uV4Mo:{value:1}},UR={uV4R:{value:[0,T.rock.relief,0,0]},uV4R2:{value:[T.rock.side,0,0,0]}},UF={uV4F:{value:[0,T.rock.foot.tile,T.rock.foot.contrast,T.rock.foot.tone]},uV4F2:{value:[T.rock.foot.relief,T.rock.foot.riser,T.rock.foot.tread,T.rock.foot.top]}},US={uV4St:{value:[0,T.rock.stoneTile,T.rock.stoneContrast,T.rock.stoneRelief]},uV4RockC:{value:null},uV4RockN:{value:null},uV4Mean:{value:[1,1,1]}},R_PARS=`uniform sampler2D uV4Rip;uniform vec4 uV4W,uV4W2,uV4W3,uV4S,uV4S2;uniform vec3 uV4Bed;uniform float uV4Mo;
`,A_GUST="vec2 f3sl=vec2(0.);float f3va=0.,f3hg=0.,f3t=uSeaTime*uF3Flow.z,f3g=uF3W.y*f3gust;",A_NORMAL="f3n=normalize(vec3(nrm.x-f3sl.x,nrm.y,nrm.z-f3sl.y));",A_BODY="vec2 f3sh=normalize(uF3Sun.xz+vec2(1e-4));",A_SHORE="if(uRiverSurface>.5&&uShore.w>.5){",A_FOAM="col=mix(col,uShoreFoamColor,clamp(foamAmt,0.,.82));",G_GUST=`/* flow2 valley4 (flow2-valley4.js): cat's paws. The wind ruffles the river in patches and leaves glassy lanes between
           them and in the lee of the walls: there the canyon's picture holds together */
        float v4rough=1.,v4t=uSeaTime*uV4Mo;vec2 v4p=vWorld.xz+uF3Flow.xy*v4t;
        if(uV4W.x>.001){
          vec2 v4q=v4p*vec2(.019,.0075);
          float v4a=seaNoise(v4q+vec2(v4t*.005,v4t*.009))*.62+seaNoise(v4q*2.9+vec2(3.1,7.7)-vec2(0.,v4t*.016))*.38;
          float v4lee=mix(uV4W3.x,1.,smoothstep(1.,16.,max(vShore.y,0.)));
          v4rough=mix(1.,mix(uV4W.z,1.,smoothstep(.26,.5,v4a))*v4lee,uV4W.x);
          f3gust*=mix(1.,uV4W3.y+(1.-uV4W3.y)*v4rough,uV4W.x);
        }
        `,G_RIPPLE=`/* flow2 valley4: fine wind ripples, a made ripple map at three sizes crossing one another; the smallest only exists near the
           lens. Each is drawn while a pixel can hold its waves (and read only there); what the pixel can no longer hold is kept
           as roughness */
        if(uV4W.x>.001){
          float v4tx=f3px*512.,v4c=v4t*uV4W2.w;
          mat2 v4R1=mat2(.956,.292,-.292,.956),v4R2=mat2(.921,-.391,.391,.921),v4R3=mat2(.985,-.174,.174,.985);
          vec2 v4dx=dFdx(vWorld.xz),v4dy=dFdy(vWorld.xz);
          float v4k1=1.-smoothstep(3.,40.,v4tx/uV4W2.x),v4k2=1.-smoothstep(3.,40.,v4tx/uV4W2.y),v4k3=1.-smoothstep(3.,40.,v4tx/uV4W2.z);
          float v4a1=uV4W.y*v4rough*uV4W.x,v4a2=uV4W.y*.65*v4rough*uV4W.x,v4a3=uV4W.w*(.4+.6*v4rough)*uV4W.x;
          if(v4k1*v4a1>.0004){
            vec3 v4m=textureGrad(uV4Rip,v4R1*v4p/uV4W2.x+vec2(.013,.071)*v4c,v4R1*v4dx/uV4W2.x,v4R1*v4dy/uV4W2.x).xyz;
            f3sl+=((v4m.xy*2.-1.)*v4R1)*(3.*v4a1*v4k1);f3hg+=(v4m.z-.5)*v4a1*v4k1*uV4W3.z;
          }
          if(v4k2*v4a2>.0004){
            vec3 v4m=textureGrad(uV4Rip,v4R2*v4p/uV4W2.y+vec2(-.05,.21)*v4c,v4R2*v4dx/uV4W2.y,v4R2*v4dy/uV4W2.y).xyz;
            f3sl+=((v4m.xy*2.-1.)*v4R2)*(3.*v4a2*v4k2);
          }
          if(v4k3*v4a3>.0004){
            vec3 v4m=textureGrad(uV4Rip,v4R3*v4p/uV4W2.z+vec2(.004,.027)*v4c,v4R3*v4dx/uV4W2.z,v4R3*v4dy/uV4W2.z).xyz;
            f3sl+=((v4m.xy*2.-1.)*v4R3)*(3.*v4a3*v4k3);f3hg+=(v4m.z-.5)*v4a3*v4k3*2.*uV4W3.z;
          }
          f3va+=.5*(v4a1*v4a1*(1.-v4k1*v4k1)+v4a2*v4a2*(1.-v4k2*v4k2)+v4a3*v4a3*(1.-v4k3*v4k3));
        }
        `,G_BODY=`/* flow2 valley4: the shallows. The bank goes on under the water as a shelving bed (the mesh's own bed drops to 6 m within
           3 m of the bank, which left only a pale rim): over the first metres the bed shows through, wet cobbled stone of the
           bank's own shade, bent a little by the ripples; the pale blue stays as a tinge over the middle depths; then the deep body */
        if(uV4S.x>.001){
          float v4d=min(max(-vShore.x,0.),max(vShore.y,0.)*uV4S.w+.03);
          f3body=mix(f3body,mix(uF2Deep,uF2Shallow,exp(-v4d*uF2Tone.x*1.5)*uV4S2.x)*uF3B.x,uV4S.x);
          float v4see=exp(-v4d*uV4S.y)*uV4S.x*(1.-smoothstep(.08,.7,f3px));
          if(v4see>.004){
            float v4lod=log2(max(f3px*176.,1.));
            vec2 v4b=vWorld.xz+f3sl*(.25+.6*v4d);
            float v4c1=textureLod(uV4Rip,mat2(.8,.6,-.6,.8)*v4b/2.9,v4lod).z,v4c2=textureLod(uV4Rip,v4b/.83+.37,v4lod+1.8).z;
            float v4cob=clamp(.5+((v4c1-.5)*3.2+(v4c2-.5)*1.6)*uV4S2.z,0.,1.);
            f3body=mix(f3body,uV4Bed*(.4+1.2*v4cob*v4cob),v4see);
          }
        }
        `,G_EDGE=`/* flow2 valley4: the water's edge. A thin lap line that rises and falls a hand's width at the bank, out of step along it;
         and the canyon's air over the far water */
      if(uRiverSurface>.5&&f3w>.001&&(uV4S.x>.001||uV4S2.w>0.)){
        float v4px=fwidth(vWorld.x)+fwidth(vWorld.z)+1e-3,v4tt=uSeaTime*uV4Mo;
        if(uV4S.x*uV4S.z>.001&&v4px<1.2&&abs(vShore.y-.1)<1.3){
          float v4in=vShore.y+(seaNoise(vWorld.xz*1.3+vec2(4.1,2.7))-.5)*.35+sin(v4tt*.9+seaNoise(vWorld.xz*.17)*12.)*.06;
          float v4line=(1.-smoothstep(0.,.07+v4px*1.2,abs(v4in-.1)))*smoothstep(.3,.55,seaNoise(vWorld.xz*.6+vec2(1.7,9.2)+v4tt*.05))*(1.-smoothstep(.25,1.2,v4px));
          col=mix(col,mix(col,uF2Fog.rgb,.55)+.02,v4line*uV4S.z*uV4S.x*f3w);
        }
        col=mix(col,uF2Fog.rgb,(1.-exp(-vDist*uV4S2.w))*f3w);
      }
      `;function river(args){const{THREE,seaMaterial,journey,CONFIG}=args;if(ctx.THREE||=THREE,ctx.journey||=journey,ctx.CONFIG||=CONFIG,!THREE||!seaMaterial?.isShaderMaterial){state.water="no canyon river";return}const W3=window.__FLOW2_VALLEY3_WATER__;if(!/^on/.test(W3?.state?.water||"")){state.water="the third round's water is not on here ("+(W3?.state?.water||"not loaded")+"): the river stays as it is";return}let fs=seaMaterial.fragmentShader;const once=a=>fs.split(a).length===2;if(fs.includes("uV4Rip")){state.water="already installed";return}if(!once(A_SHORE)){state.water="the river shader has changed: left as it is";return}const done=[],skipped=[],put=(name,anchor,code,after)=>{once(anchor)?(fs=fs.replace(anchor,()=>after?anchor+code:code+anchor),done.push(name)):skipped.push(name)};T.water.on&&once(A_GUST)&&once(A_NORMAL)?(put("paws",A_GUST,G_GUST),put("ripples",A_NORMAL,G_RIPPLE)):skipped.push("ripples"),T.shore.on&&(put("shallows",A_BODY,G_BODY),once(A_FOAM)?(fs=fs.replace(A_FOAM,"col=mix(col,uShoreFoamColor,clamp(foamAmt*(1.-uV4S2.y),0.,.82));"),done.push("foam")):skipped.push("foam")),put("edge",A_SHORE,G_EDGE),seaMaterial.fragmentShader=R_PARS+fs,Object.assign(seaMaterial.uniforms,UW),seaMaterial.needsUpdate=!0,ctx.sea=seaMaterial,state.water="on ("+done.join(", ")+")"+(skipped.length?" \xB7 not found: "+skipped.join(", "):""),document.documentElement.dataset.flow2Valley4="on",start()}const count=(s,a)=>s.split(a).length-1,W_MAIN="void main() {",W_SCREE="      float screeM=0.;",W_EMISSIVE="#include <emissivemap_fragment>",W_ROCKVAR="      vec3 rockVar=vec3(1.);   // water streaks / varnish",G_FOOT=`      /* flow2 valley4 (flow2-valley4.js): the low shelves and the wall's foot at the water, the stepped rock the lens passes at
         15\u201340 m. They were smooth pale putty. Here: the photographed bedded stone at a close size on all three faces (level
         beds on the risers, their traces across the treads), its relief turning the surface, the riser a tone darker than
         the tread, wet and dark only at the lap line. Read only there (explicit gradients). */
      vec3 v4Px=dFdx(P),v4Py=dFdy(P);
      float v4z=uV4F.x*(1.-smoothstep(uV4F2.w-3.5,uV4F2.w,P.y))*(1.-smoothstep(.05,.16,foot));
      if(v4z>.004){
        vec3 v4q=P/uV4F.y,v4qx=v4Px/uV4F.y,v4qy=v4Py/uV4F.y;
        mat2 v4T=mat2(.8,.6,-.6,.8);
        vec2 v4ua=v4q.zy,v4ub=v4q.xy+vec2(.37,0.),v4ut=v4T*v4q.xz+vec2(.29,.83);
        vec2 v4tx=v4T*v4qx.xz,v4ty=v4T*v4qy.xz;
        vec3 v4c=(textureGrad(uV4RockC,v4ua,v4qx.zy,v4qy.zy).rgb*W.x+textureGrad(uV4RockC,v4ut,v4tx,v4ty).rgb*W.y+textureGrad(uV4RockC,v4ub,v4qx.xy,v4qy.xy).rgb*W.z)/uV4Mean;
        float v4l=clamp(aLuma(v4c),.2,2.8);
        /* wet and dark only where the river laps (to about 1.5 m, an uneven upper edge); the page darkens the foot evenly up
           to 5 m, which hid the stone: above the lap zone that is taken back, so the shelf faces are dry stone that can be read */
        float v4wb=mix(1.,.45,1.-smoothstep(.4,5.,P.y)),v4wn=mix(1.,.5,1.-smoothstep(.35,1.5,P.y+(aNoise(P.xz*.45+vec2(2.1,7.3))-.5)*.7));
        rock*=mix(1.,(v4wn/v4wb)*clamp(pow(v4l,uV4F.z),.26,1.9)*uV4F.w*mix(uV4F2.y,uV4F2.z,smoothstep(.25,.85,N0.y)),v4z);
        vec3 v4na=textureGrad(uV4RockN,v4ua,v4qx.zy,v4qy.zy).xyz*2.-1.,v4nb=textureGrad(uV4RockN,v4ub,v4qx.xy,v4qy.xy).xyz*2.-1.,v4nt=textureGrad(uV4RockN,v4ut,v4tx,v4ty).xyz*2.-1.;
        vec2 v4nr=v4nt.xy*v4T;
        vec3 v4d=(vec3(0.,v4na.y,v4na.x)*W.x+vec3(v4nr.x,0.,v4nr.y)*W.y+vec3(v4nb.x,v4nb.y,0.)*W.z)*(uV4F2.x*v4z);
        Nr=normalize(Nr+v4d-Nr*dot(Nr,v4d));
      }
`,G_RELIEF=`      /* flow2 valley4 (flow2-valley4.js): the wall's relief read in the shade as well. The sky and the ground light were equal, so
         a shaded wall was flat colour; here every turn of the relief (beds, cracks, joints, flutes, the photograph's relief map)
         is shaded by two soft keys that cast no shadow and have no edge: the open sky above the canyon, and the bright end of
         the canyon (the sky on the sun's side), which models the upright ribs. No texture reads. */
      if(uV4R.x>.001){
        float v4k=uV4R.x*(1.-.6*smoothstep(.6,.9,N0.y))*(1.-smoothstep(2.5,8.,foot));
        vec3 v4dn=Nr-N0;
        float v4s=dot(v4dn,normalize(vec3(N0.x*.5,.9,N0.z*.5)))*uV4R.y;
        #if NUM_DIR_LIGHTS > 0
        v4s+=dot(v4dn,normalize(vec3(sunW.x,.12,sunW.z)))*uV4R2.x;
        #endif
        rock*=1.+clamp(v4s,-.62,1.)*v4k;
      }
`,G_LIGHT=`      /* flow2 valley4: (a) no sunlit slivers on a face turned away from the sun (the relief map tilted single pixels into a sun the
         face itself cannot see); (b) low flat shelves at the water are matte wet stone, they do not glare toward the sun */
      #if NUM_DIR_LIGHTS > 0
      if(uV4R.z>.001){
        vec3 v4L=directionalLights[0].direction;
        float v4g=dot(normalize(mat3(viewMatrix)*N0),v4L),v4d=dot(normal,v4L);
        normal=normalize(normal-v4L*(max(v4d,0.)*(1.-smoothstep(-.1,.24,v4g))*uV4R.z));
      }
      #endif
      roughnessFactor=mix(roughnessFactor,.97,uV4R.w*smoothstep(.45,.8,N0.y)*(1.-smoothstep(5.,9.,P.y)));
      `,G_STONE=`      /* flow2 valley4 (flow2-valley4.js): the shore's boulders carry the photographed stone of the walls (its light and shade, its relief) */
      if(uV4St.x>.001){
        vec3 v4q=P/uV4St.y;
        float v4f=uV4St.x*(1.-smoothstep(uV4St.y*.012,uV4St.y*.045,foot));
        vec3 v4c=(texture2D(uV4RockC,v4q.zy).rgb*W.x+texture2D(uV4RockC,v4q.xz).rgb*W.y+texture2D(uV4RockC,v4q.xy).rgb*W.z)/uV4Mean;
        rock*=mix(1.,clamp(pow(clamp(aLuma(v4c),.25,2.6),uV4St.z),.3,1.8),v4f);
        float v4cv=1.;
        Nr=aTriN(uV4RockN,v4q,Nr,W,uV4St.w*v4f,v4cv);
      }
`;function walls(built){if(!built?.scene){state.rock="no canyon handed over";return}const seen=new Set;built.scene.traverse(object=>{for(const material of[].concat(object.material||[])){if(!material?.userData?.alpineTerrain||seen.has(material)||typeof material.onBeforeCompile!="function")continue;seen.add(material);const compile=material.onBeforeCompile,key=material.customProgramCacheKey;material.onBeforeCompile=function(shader,renderer){compile.call(this,shader,renderer);let f=shader.fragmentShader;if(!(f.includes(`#define ALP_LITE
`)||f.includes("uV4R")||f.includes("uV4St")||!f.includes(W_MAIN))){if(f.includes(`#define ALP_BANK
`)){const edits=[["relief",W_SCREE,(T.rock.foot.on?G_FOOT:"")+G_RELIEF+W_SCREE],["light",W_EMISSIVE,G_LIGHT+W_EMISSIVE]];let any=!1;for(const[name,a,b]of edits){const n=count(f,a);state.patches[name]=n===1?"on":"skipped ("+n+")",n===1&&(f=f.replace(a,()=>b),any=!0)}if(!any){state.rock="the wall shader has changed: left as it was";return}shader.fragmentShader=f.replace(W_MAIN,`uniform vec4 uV4R,uV4R2,uV4F,uV4F2;uniform vec3 uV4Mean;uniform sampler2D uV4RockC,uV4RockN;
`+W_MAIN);for(const k of Object.keys(UR))shader.uniforms[k]=UR[k];for(const k of Object.keys(UF))shader.uniforms[k]=UF[k];for(const k of["uV4RockC","uV4RockN","uV4Mean"])shader.uniforms[k]=US[k];state.programs++,state.rock="on"}else if(f.includes(`#define ALP_PROP
`)&&T.rock.on){const n=count(f,W_ROCKVAR);if(state.patches.stones=n===1?"on":"skipped ("+n+")",n!==1)return;shader.fragmentShader=f.replace(W_ROCKVAR,()=>G_STONE+W_ROCKVAR).replace(W_MAIN,`uniform vec4 uV4St;uniform vec3 uV4Mean;uniform sampler2D uV4RockC,uV4RockN;
`+W_MAIN);for(const k of Object.keys(US))shader.uniforms[k]=US[k];state.programs++}}},material.customProgramCacheKey=function(){return(key?key.call(this):"")+"|flow2-valley4-1"},material.needsUpdate=!0}}),state.rock==="not built yet"&&(state.rock=seen.size?"waiting for the walls to be drawn":"no terrain material found"),start()}const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)},luma=c=>.2126*c[0]+.7152*c[1]+.0722*c[2],held=new Map;let heldAt="",heldWater=NaN,heldFar=NaN;const theirsArg={water:0,far:0};function theirs(amounts){if(O11C3){if(amounts.water===heldWater&&amounts.far===heldFar)return;heldWater=amounts.water,heldFar=amounts.far}else{const sig=JSON.stringify(amounts);if(sig===heldAt)return;heldAt=sig}const targets={water:window.__FLOW2_VALLEY3_WATER__?.tune,rock:window.__FLOW2_VALLEY3_ROCK__?.tune,far:window.__FLOW2_VALLEY3_FAR__?.tune};for(const who of Object.keys(T.theirs)){const tune=targets[who],amount=amounts[who]||0;if(tune)for(const[pathKey,value]of Object.entries(T.theirs[who])){const keys=pathKey.split("."),last2=keys.pop();let o=tune;for(const k of keys)o=o?.[k];if(!o||typeof o[last2]!="number")continue;const id=who+":"+pathKey;held.has(id)||held.set(id,o[last2]),o[last2]=held.get(id)+(value-held.get(id))*amount}}state.theirs=Object.fromEntries(held)}let running=!1,last=0,initDone=!1;function start(){running||(running=!0,(function frame(now){if(requestAnimationFrame(frame),O11C3&&initDone&&canyonCovered()){last=now||0;return}const dt=Math.min(.1,Math.max(0,((now||0)-last)/1e3));last=now||0;const S=window.__MONTIS_STUDY__,THREE=ctx.THREE,renderer=ctx.renderer||S?.renderer,p=+(ctx.journey||S?.journey)?.progress,LF=window.__FLOW2_LIFT_FADE__,dial=Number.isFinite(p)?1-smooth(LF?LF[0]:9.7,LF?LF[1]:10.7,p):1,A=Math.min(1,Math.max(0,+T.amount||0)),riverDial=Number.isFinite(p)?1-smooth(LF?LF[0]:9.6,LF?LF[1]:10.3,p):1;if(rippleBitmap&&THREE&&renderer&&!UW.uV4Rip.value){const t=new THREE.Texture(rippleBitmap);t.wrapS=t.wrapT=THREE.RepeatWrapping,t.flipY=!1,t.generateMipmaps=!0,t.colorSpace=THREE.NoColorSpace,t.minFilter=THREE.LinearMipmapLinearFilter,t.magFilter=THREE.LinearFilter,t.anisotropy=Math.min(8,renderer.capabilities?.getMaxAnisotropy?.()||4),t.needsUpdate=!0,UW.uV4Rip.value=t;try{renderer.initTexture?.(t)}catch{}rippleAt=2,state.ripple="uploaded"}else rippleAt>0&&--rippleAt===0&&(state.ripple="on");state.ripple==="on"&&(rippleFade=Math.min(1,rippleFade+dt/.8));const ready=rippleFade*rippleFade*(3-2*rippleFade),w=UW.uV4W.value,w2=UW.uV4W2.value,w3=UW.uV4W3.value,s=UW.uV4S.value,s2=UW.uV4S2.value;w[0]=T.water.on?A*ready:0,w[1]=T.water.ripple,w[2]=T.water.calm,w[3]=T.water.mid,w2[0]=T.water.tiles[0],w2[1]=T.water.tiles[1],w2[2]=T.water.tiles[2],w2[3]=T.water.time,w3[0]=T.water.lee,w3[1]=T.water.ease,w3[2]=T.water.crest,s[0]=T.shore.on?A*ready:0,s[1]=T.shore.see,s[2]=T.shore.lap,s[3]=T.shore.perMetre,s2[0]=T.shore.tint,s2[1]=T.shore.on?T.shore.foam*A*riverDial:0,s2[2]=T.shore.cobble,s2[3]=T.air.on?T.air.river*A*riverDial:0,UW.uV4Mo.value=still.matches?0:1;const fog=ctx.sea?.uniforms?.uF2Fog?.value,light=fog?Math.min(1.6,Math.max(.25,luma([fog.x,fog.y,fog.z])/.62)):1,bed=UW.uV4Bed.value;bed[0]=T.shore.bed[0]*light,bed[1]=T.shore.bed[1]*light,bed[2]=T.shore.bed[2]*light;const r=UR.uV4R.value,st=US.uV4St.value,on=T.rock.on?A*dial:0;r[0]=on,r[1]=T.rock.relief,r[2]=on*T.rock.slivers,r[3]=on*T.rock.matte,UR.uV4R2.value[0]=T.rock.side;const V3=window.__FLOW2_VALLEY3_ROCK__;!US.uV4RockC.value&&V3?.state?.textures==="on"&&V3.uniforms?.v3RockC?.value&&(US.uV4RockC.value=V3.uniforms.v3RockC.value,US.uV4RockN.value=V3.uniforms.v3RockN.value,US.uV4Mean.value=V3.uniforms.uV3Mean.value,state.stones="on");const F=T.rock.foot,f=UF.uV4F.value,f2=UF.uV4F2.value;if(f[0]=US.uV4RockC.value?on*F.on:0,f[1]=F.tile,f[2]=F.contrast,f[3]=F.tone,f2[0]=F.relief,f2[1]=F.riser,f2[2]=F.tread,f2[3]=F.top,st[0]=US.uV4RockC.value?on*T.rock.stones:0,st[1]=T.rock.stoneTile,st[2]=T.rock.stoneContrast,st[3]=T.rock.stoneRelief,theirsArg.water=/^on/.test(state.water)&&T.shore.on?A:0,theirsArg.far=T.air.on?A:0,theirs(O11C3?theirsArg:{water:theirsArg.water,far:theirsArg.far}),!initDone){const rippleDone=state.ripple==="on"&&rippleFade>=1||state.ripple.startsWith("failed"),rockDone=!!(US.uV4RockC.value||riverOnly||!T.rock.on||!V3||/^(off|failed|small|not|low)/.test(V3.state?.textures||""));rippleDone&&rockDone&&(initDone=!0)}})())}const prevLight=window.__FLOW2_CANYON_LIGHT__;window.__FLOW2_CANYON_LIGHT__={...prevLight||{},install(args){try{prevLight?.install?.(args)}finally{try{river(args||{})}catch(error){state.water="failed: "+(error?.message||error),console.warn("flow2 valley4: the river stays as it was",error)}}}};const host=window.__FLOW2_FINE_JOURNEY__||={},before=host.canyon;host.canyon=function(handles={}){try{before?.call(this,handles)}finally{if(ctx.THREE||=handles.THREE,ctx.renderer||=handles.renderer,!handles.lite&&!riverOnly)try{walls(handles.canyon)}catch(error){state.rock="failed: "+(error?.message||error),console.warn("flow2 valley4: the walls keep their look",error)}else state.rock="not on the lighter drawing"}}})();
}catch(e){self.reportError?self.reportError(e):setTimeout(()=>{throw e})}
