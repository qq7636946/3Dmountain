import*as THREE from"three";import{decodedFirst}from"./perf-firstpass.js?v=i15-mw30beoi";/* H13 phone: the same coast as the desktop (?phoneLate=0 = before) */const H13_LATE=(()=>{try{return document.documentElement.hasAttribute("data-phone-pics-on")&&new URLSearchParams(location.search).get("phoneLate")!=="0"}catch{return!1}})();/* H12 sea (2026-12-22): shelf, broken shore foam and crisper rock, painted once into the sea picture; ?h12sea=0 = as before */const H12_SEA=(()=>{try{return document.documentElement.hasAttribute("data-home12")&&(H13_LATE||!matchMedia("(max-width: 720px), (pointer: coarse)").matches)&&new URLSearchParams(location.search).get("h12sea")!=="0"}catch{return!1}})();const H13_COAST=(()=>{const H13SW=name=>{try{return document.documentElement.hasAttribute("data-h13")&&new URLSearchParams(location.search).get("h13"+name)!=="0"}catch{return!1}};return H13SW("coast")})();const ROWS=[[-.65,.29,.42,-.2,0],[.98,-.48,.54,.22,1],[2.16,.28,.52,-.15,0],[3.32,-.48,.6,.32,1],[4.5,.3,.55,-.25,1],[5.78,-.42,.5,.1,0]],FIXED_WIDE=[[-.744,.34,.32,-.32,0],[.728,.31,.38,.38,1],[-.856,-.14,.28,.54,1],[.864,-.18,.3,-.36,0],[-.416,-.45,.27,-.14,1],[.448,-.49,.34,.2,0]],FIXED_NARROW=[[-.8,.34,.24,-.32,0],[.784,.23,.26,.38,1],.../* H13 phone: the two lower ones change heights, the left one lay behind the words */H13_LATE?[[-.86,-.43,.25,.42,1],[.88,-.24,.25,-.24,0]]:[[-.8,-.25,.28,.42,1],[.752,-.43,.22,-.24,0]]];export function createOceanIslands({waterUniforms,gradeGlsl,viewGlsl,waterGlsl,small,reducedMotion,fixedBackground=!1,renderer}){const geometry=new THREE.InstancedBufferGeometry,plane=new THREE.PlaneGeometry(1,1);geometry.index=plane.index,geometry.setAttribute("position",plane.attributes.position),geometry.setAttribute("uv",plane.attributes.uv),geometry.setAttribute("aPose",new THREE.InstancedBufferAttribute(new Float32Array(ROWS.flatMap(r=>r.slice(0,4))),4)),geometry.setAttribute("aTile",new THREE.InstancedBufferAttribute(new Float32Array(ROWS.map(r=>r[4])),1)),geometry.instanceCount=ROWS.length;let layoutMode="";function placeIslands(aspect){const mode=fixedBackground?aspect<1?"narrow":"wide":"travel";if(mode===layoutMode)return;layoutMode=mode;const rows=mode==="narrow"?FIXED_NARROW:mode==="wide"?FIXED_WIDE:ROWS,pose=geometry.getAttribute("aPose"),tile=geometry.getAttribute("aTile");rows.forEach((row,i)=>{pose.array.set(row.slice(0,4),i*4),tile.array[i]=row[4]}),pose.needsUpdate=tile.needsUpdate=!0,geometry.instanceCount=rows.length}const blank=new THREE.DataTexture(new Uint8Array([128,128,0,0]),1,1);blank.needsUpdate=!0;const material=new THREE.ShaderMaterial({transparent:!0,premultipliedAlpha:!0,depthTest:!1,depthWrite:!1,uniforms:{...waterUniforms,uIsland:{value:blank},uIslandForm:{value:blank},uIslandOn:{value:0},uIslandLayout:{value:new THREE.Vector2(1,1)}},vertexShader:`
      uniform vec2 uRes,uIslandLayout; uniform vec4 uView;
      attribute vec4 aPose; attribute float aTile;
      varying vec2 vUv,vWorld; varying vec3 vMap; varying float vTile;
      void main(){
        float c=cos(aPose.w),s=sin(aPose.w),size=aPose.z*uIslandLayout.y;
        vec2 q=position.xy*size;
        vWorld=aPose.xy*vec2(uIslandLayout.x,1.)+mat2(c,s,-s,c)*q;
        vec2 p=(vWorld-uView.xy)/uView.z;
        gl_Position=vec4(p*vec2(2.*uRes.y/uRes.x,2.),0.,1.);
        vUv=uv;vTile=aTile;vMap=vec3(c,s,size);
      }`,fragmentShader:`
      ${viewGlsl}
      ${waterGlsl}
      ${gradeGlsl}
      uniform sampler2D uIsland,uIslandForm; uniform float uIslandOn; uniform vec4 uRockLook;
      varying vec2 vUv,vWorld; varying vec3 vMap; varying float vTile;
      vec2 atlasUv(vec2 uv){return vec2((clamp(uv.x,.002,.998)+vTile)*.5,clamp(uv.y,.002,.998));}
      float islandHeight(vec2 uv){return texture2D(uIslandForm,atlasUv(uv)).b;}
      float ridgeShadow(vec2 uv,float height,vec2 toSun){
        // Short height-field rays reveal the actual gullies under the moving sea's sun.
        // Keep a soft penumbra; there is no baked light direction when islands rotate.
        float shade=0.;
        for(int i=1;i<=4;i++){
          float stepSize=float(i)*.022;
          float blocker=islandHeight(uv+toSun*stepSize)-height-stepSize*uSun.z*1.85;
          shade=max(shade,smoothstep(.005,.035,blocker)*(1.-float(i)*.09));
        }
        return shade;
      }
      void main(){
        vec2 screenUv=gl_FragCoord.xy/uRes;
        float displacement,face,crest;
        float reach=waveMask(waveFront((gl_FragCoord.xy-.5*uRes)/uRes.y,displacement,face,crest));
        if(reach<.001||uIslandOn<.001)discard;
        // The passing transition bends the coast by the exact same world displacement as the sea beneath it.
        vec2 shift=-uWaveA.xy*displacement*.35*uView.z;
        vec2 world=vWorld+shift;
        vec2 uv=vUv+mat2(vMap.x,-vMap.y,vMap.y,vMap.x)*shift/vMap.z;
        vec2 at=atlasUv(uv);vec4 t=texture2D(uIsland,at);
${H12_SEA?`        float h12Edge=smoothstep(0.,.07,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
        float h12Wide=(textureLod(uIsland,at,3.5).a*.45+textureLod(uIsland,at,5.2).a*.55)*h12Edge;   /* H12: the same distance field, blurred: a wide shelf round the coast */
        if(max(t.a,h12Wide)<.003)discard;
`:"        if(t.a<.003)discard;\n"}        vec3 form=texture2D(uIslandForm,at).rgb;
        vec2 normalXY=(form.rg-.5)*2.;
        normalXY=mat2(vMap.x,vMap.y,-vMap.y,vMap.x)*normalXY;
        vec3 landN=normalize(vec3(normalXY,sqrt(max(.025,1.-dot(normalXY,normalXY)))));
        // Native alpine mineral colour and detailed erosion normals. Warm rock
        // ridges / cool sheltered gullies, with the same single sun as the sea.
        vec3 albedo=mix(t.rgb,vec3(dot(t.rgb,vec3(.3,.59,.11))),uRockLook.x);
        albedo*=mix(vec3(1.),vec3(.90,.97,1.08),uRockLook.y)*uRockLook.z;   // ROCK_LOOK (world-ocean.js): default .12 / 0 / 1 = as before
${H12_SEA?`        /* H12: the rock's own grain a little crisper, its gullies a little deeper */
        albedo=clamp(albedo+(t.rgb-textureLod(uIsland,at,2.6).rgb)*.75,0.,1.);
        albedo*=clamp(1.+(form.b-textureLod(uIslandForm,at,4.).b)*2.6,.62,1.22);
`:""}        vec3 key=mix(vec3(1.08,1.01,.91),uGlintCol,.30);
        float facing=max(dot(landN,uSun),0.);
        vec2 localSun=mat2(vMap.x,-vMap.y,vMap.y,vMap.x)*uSun.xy;
        float shelter=ridgeShadow(uv,form.b,localSun);
        vec3 rock=albedo*(uAmbientTint+key*facing*.82*uSunEnergy*(1.-shelter*.72));
        rock=mix(rock,uFarCol,.025*(1.-form.b));
        float distance=(t.a-.5)*48.;
        vec3 result;
        if(distance>10.){
          rock*=1.-oceanCloudShadow(world,uView.z)*.55;
          result=oceanFrame(rock,screenUv);
        }else{
          vec3 waterN;float d,shadow,swell;
          readOceanSurface(world,uView.z,waterN,d,shadow,swell);
${H13_COAST?"          float coast=distance-clamp(swell*15.,-.9,6.);   /* H13: a wave may wash over the rock, the rock may not grow past its own coast (black ribbons) */\n":"          float coast=distance-swell*15.;\n"}          float aa=max(.55,fwidth(distance)*1.05);
          float land=smoothstep(-aa,aa,coast);
          float wet=(1.-smoothstep(1.,8.,max(coast,0.)))*land;
          rock=mix(rock,rock*.82+uDeep*.05,wet*.68);
          rock*=1.-shadow*.55;
          rock=oceanFrame(rock,screenUv);
          // A depth continuum, with the actual swell still visible through the shallow water.
          float shallow=(1.-smoothstep(1.,23.,max(-distance,0.)))*(1.-land);
          vec3 water=mix(oceanBase(d),mix(uDeep,uLit,.64),shallow*.30);
${H12_SEA?`          /* H12: shallow turquoise over a pale shelf, patchy like sand and weed, fading into the deep blue */
          float h12Patch=texture2D(uNoise,world*1.35+vec2(.21,.67)).r*.6+texture2D(uNoise,world*4.7).g*.4;
          float h12Shelf=smoothstep(.02,.44,h12Wide)*(1.-land);
          water=mix(water,water*vec3(.80,1.05,1.06)+vec3(-.004,.030,.034),h12Shelf*(.55+.45*smoothstep(.36,.62,h12Patch)));
          water=mix(water,vec3(.235,.475,.530)*(.86+.28*smoothstep(-.5,1.,d)),h12Shelf*shallow*(.30+.34*smoothstep(.34,.66,h12Patch)));
`:""}          // A soft submerged rock shelf anchors the coast into the water.
          water*=1.-shelter*.16*shallow;
          float broken=texture2D(uNoise,world*3.4+vec2(uView.w*.002,0.)).b;
          vec2 inward=normalize(vec2(dFdx(distance),dFdy(distance))+vec2(.00001));
          float windward=.25+.75*max(dot(inward,uSeaWind),0.);
          float foam=(1.-smoothstep(1.,4.,abs(coast+1.4)))*smoothstep(-.055,.065,swell)
                    *smoothstep(.32,.59,broken)*windward*.40;
          water=mix(water,uFoam*.86,foam);
${H12_SEA?`          /* H12: the broken wash on the rocks and a thinner, torn line further out */
          {
            float fa=texture2D(uNoise,world*6.1+vec2(.4,.1)).b*.55+texture2D(uNoise,world*13.7).a*.45;
            float fb=texture2D(uNoise,world*2.1+vec2(.7,.3)).g;
            float lapAt=coast+1.6+(fb-.5)*7.;
            float lap=(1.-smoothstep(.4,3.4,abs(lapAt)))*smoothstep(.44,.60,fa)*(.35+.65*smoothstep(.40,.62,fb));
            float outAt=coast+8.5+(fb-.5)*13.;
            float outer=(1.-smoothstep(.3,2.0,abs(outAt)))*smoothstep(.50,.64,fa)*smoothstep(.45,.65,fb);
            water=mix(water,uFoam*.94,clamp(lap*(.45+.55*windward)*.78+outer*.34,0.,1.)*(1.-land));
          }
`:""}          water=finishOceanSurface(water,waterN,shadow,mix(1.,.62,shallow),world,uView.z,screenUv);
          result=mix(water,rock,land);
        }
        float alpha=${H12_SEA?"max(smoothstep(.0,.13,t.a),smoothstep(.0,.05,h12Wide))":"smoothstep(.0,.13,t.a)"}*reach*uIslandOn;
        result=fiGrade(clamp(result,0.,1.));
        gl_FragColor=vec4(result*alpha,alpha);
      }`}),mesh=new THREE.Mesh(geometry,material);mesh.name="Alpine valley islands \xB7 shared ocean shore",mesh.frustumCulled=!1,mesh.renderOrder=4.5,mesh.visible=!1;let disposed=!1,textures=null,pending=null;const loadDecoded=(loader,url)=>loader.loadAsync(url).then(texture=>decodedFirst(texture));function load(){if(pending)return pending;const loader=new THREE.TextureLoader,opt2d=document.documentElement.hasAttribute("data-rise-opt2")&&new URLSearchParams(location.search).get("opt2D")!=="0",opt2dSmall=opt2d&&!!window.__FLOW2_QUALITY__&&window.__FLOW2_QUALITY__.start==="low",suffix=small||opt2dSmall?"-small.webp":".webp",atlasUrl=name=>opt2d&&suffix===".webp"&&name==="valley-islands-form-v3"?new URL("../assets/ocean/opt2d/valley-islands-form-v3-nl60.webp",import.meta.url).href:new URL("../assets/ocean/"+name+suffix,import.meta.url).href;return pending=Promise.all(["valley-islands-albedo-v3","valley-islands-form-v3"].map(name=>loadDecoded(loader,atlasUrl(name)))).then(loaded=>{if(disposed){loaded.forEach(t=>t.dispose());return}textures=loaded;for(const texture of textures)texture.colorSpace=THREE.NoColorSpace,texture.generateMipmaps=!0,texture.minFilter=THREE.LinearMipmapLinearFilter,texture.magFilter=THREE.LinearFilter,texture.anisotropy=small?1:H13_COAST?4:2,renderer.initTexture(texture);material.uniforms.uIsland.value=textures[0],material.uniforms.uIslandForm.value=textures[1],material.uniforms.uIslandOn.value=1}).catch(error=>{console.warn("Ocean island atlases could not load:",error)}),pending}return{mesh,load,update({visible,alpha,aspect}){placeIslands(aspect),mesh.visible=visible&&!!textures,material.uniforms.uIslandLayout.value.set(aspect/1.6,Math.min(1,Math.max(.62,aspect/1.5))),material.uniforms.uIslandOn.value=textures?alpha:0},get state(){return{ready:!!textures,instances:geometry.instanceCount,triangles:geometry.instanceCount*2,drawCalls:1,textures:2,layout:layoutMode}},dispose(){disposed=!0,textures?.forEach(t=>t.dispose()),blank.dispose(),material.dispose(),geometry.dispose()}}}