(()=>{"use strict";if(new URLSearchParams(location.search).get("beam")!=="dots")return;const T={gap:.064,size:1.45,speed:.03,glow:.28,ahead:.32,arrows:1.3,arrow:5.8,head:1,bright:1.5,tribs:.55,colour:"#d6ecfb",lamp:"#c6e9f9"},S={stage:"waiting",patched:0};window.__RIVER_DOTS__={tune:T,state:S};const DECL=`uniform vec4 uDotA,uDotB,uDotC; uniform vec3 uDotCol,uDotLamp;
`,BLOCK=`
  #ifdef RIVER_DOTS
  {
    /* derivatives first (before any discard): world units per raster px ALONG the line, canvas px per raster px ACROSS it */
    float sxp=vSide*vHalf;
    float wpp=max(length(vec2(dFdx(vS),dFdy(vS))),1e-6);
    float cpr=max(length(vec2(dFdx(sxp),dFdy(sxp))),1e-4);
    float k=uDotB.w/cpr;                                   /* raster px per CSS px */
    float trib=step(.5,vKind);
    if(vStop>0. && vS>=vStop)discard;
    float x=abs(sxp)/cpr;                                  /* raster px from the line */
    float toEnd=mix(vJoin,vLen,trib)-vS;
    float s=vS-uTime*uDotA.z;                              /* the dots creep downstream (vS grows toward the lake) */
    float gap=uDotA.x*mix(1.,.82,trib);
    float f=fract(s/gap)-.5;
    float a=f*gap/wpp;                                     /* raster px along, from this dot's centre */
    float lit=step(vS-f*gap,vHead);                        /* whole dots: lit when their centre is behind the head */
    float rad=uDotA.y*k*mix(1.,.8,trib);
    float r=length(vec2(a,x));
    float dotK=1.-smoothstep(rad-.75,rad+.75,r);
    dotK+=exp(-r*r/(rad*rad*7.))*uDotA.w;
    float on=mix(uDotB.y*(1.-trib),1.,lit);
    /* chevrons on the four rivers, pointing down the water into the lake */
    float arrow=0.;
    if(uDotB.x>0. && trib<.5){
      float ag=uDotB.x, fa=fract(s/ag)-.5;
      float ap=fa*ag/wpp, hk=uDotC.z*k;
      vec2 p=vec2(ap,x), A=vec2(hk*.55,0.), B=vec2(-hk*.55,hk);
      vec2 pa=p-A, ba=B-A; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);
      float d=length(pa-ba*h), sk=.8*k;
      arrow=(1.-smoothstep(sk-.6,sk+.6,d))*mix(uDotB.y,1.,step(vS-fa*ag,vHead))*smoothstep(.12,.4,toEnd)*smoothstep(.3,.7,vS);
      dotK*=smoothstep(hk*.9,hk*1.5,abs(ap));               /* no dot under a chevron */
    }
    /* the head: a round lamp with a soft halo (retires when the light has arrived) */
    float endS=mix(vJoin,vLen,trib);
    float done=smoothstep(endS-.35,endS-.02,vHead);
    float hs=(vS-vHead)/wpp, rh=length(vec2(hs,x));
    float hr=uDotA.y*k*2.5*mix(1.,.6,trib);
    float lamp=((1.-smoothstep(hr-.75,hr+.75,rh))+exp(-rh/(hr*2.4))*.55)*(1.-done)*uDotB.z*step(0.,vHead);
    float fade=smoothstep(0.,uFadeIn*(1.+trib*1.4),vS);
    float endK=mix(smoothstep(.02,.16,toEnd),smoothstep(0.,.06,toEnd),trib);
    vec4 kk=vec4(equal(vec4(floor(vK+.5)),vec4(0.,1.,2.,3.)));
    float em=dot(uEmph,kk);
    float amp=uBright*em*uDotC.x*mix(1.,uDotC.y,trib);
    vec3 c=(uDotCol*(dotK*on+arrow)*fade*endK+uDotLamp*lamp)*amp;
    if(!(c.r+c.g+c.b>=0.)||!(c.r+c.g+c.b<1e4))c=vec3(0.);
    if(c.r+c.g+c.b<.003)discard;
    gl_FragColor=vec4(c,0.);
    return;
  }
  #endif
`;function patch(api){try{const mesh=api?.group?.children?.find(m=>m.isMesh),mat=mesh?.material,U=api?.uniforms;if(!mat||!U||mat.userData.riverDots)return;const parts=String(mat.fragmentShader).split("void main(){");if(parts.length!==2||!U.uEmph?.value||!U.uColCore?.value){S.stage="skipped: the beams shader changed",console.warn("River dots:",S.stage);return}const V4=U.uEmph.value.constructor,C=U.uColCore.value.constructor;Object.assign(U,{uDotA:{value:new V4},uDotB:{value:new V4},uDotC:{value:new V4},uDotCol:{value:new C},uDotLamp:{value:new C}}),mat.fragmentShader=parts[0]+DECL+"void main(){"+BLOCK+parts[1],mat.defines={...mat.defines||{},RIVER_DOTS:1},mat.extensions&&(mat.extensions.derivatives=!0),mat.userData.riverDots=1,mat.needsUpdate=!0;const before=mesh.onBeforeRender;mesh.onBeforeRender=function(renderer,...rest){const cv=renderer?.domElement,kc=cv&&cv.clientHeight?cv.height/cv.clientHeight:devicePixelRatio||1;return U.uDotA.value.set(Math.max(.005,+T.gap),Math.max(.3,+T.size),+T.speed||0,Math.max(0,+T.glow)),U.uDotB.value.set(Math.max(0,+T.arrows),Math.max(0,+T.ahead),Math.max(0,+T.head),kc),U.uDotC.value.set(Math.max(0,+T.bright),Math.max(0,+T.tribs),Math.max(1,+T.arrow),0),U.uDotCol.value.set(T.colour),U.uDotLamp.value.set(T.lamp),U.uHalfTrunk.value=18*kc,U.uHalfTrib.value=12*kc,before&&before.call(this,renderer,...rest)},S.stage="on",S.patched++,window.__FLOW2_PANEL__?.add({id:"riverdots",title:"\u6CB3\u6D41\u865B\u7DDA",tune:T,rows:[["\u2014 \u9EDE\u9EDE\u865B\u7DDA \u2014"],["\u9EDE\u7684\u9593\u8DDD","gap",.02,.2,.002],["\u9EDE\u7684\u5927\u5C0F\uFF08px\uFF09","size",.5,3,.05],["\u67D4\u5149","glow",0,1,.01],["\u4EAE\u5EA6","bright",0,2,.01],["\u9084\u6C92\u4EAE\u7684\u8DEF\u7DDA","ahead",0,1,.01],["\u5F80\u4E0B\u6E38\u79FB\u52D5\u901F\u5EA6","speed",0,.2,.002],["\u2014 \u7BAD\u982D\u8207\u5149\u982D \u2014"],["\u7BAD\u982D\u9593\u8DDD\uFF080\uFF1D\u7121\uFF09","arrows",0,4,.05],["\u7BAD\u982D\u5927\u5C0F\uFF08px\uFF09","arrow",2,10,.1],["\u5149\u982D","head",0,2,.01],["\u652F\u6D41\u4EAE\u5EA6","tribs",0,1.5,.01],["\u9EDE\u7684\u984F\u8272","colour","color"],["\u5149\u982D\u984F\u8272","lamp","color"]]})}catch(error){S.stage="failed: "+(error?.message||error),console.warn("River dots:",error)}}const KEY="__FLOW2_RIVER_BEAMS__";let held=window[KEY];held&&patch(held);try{Object.defineProperty(window,KEY,{configurable:!0,enumerable:!0,get:()=>held,set:v=>{held=v,v&&patch(v)}})}catch(error){console.warn("River dots: could not watch the beams",error)}})();