import*as THREE from"three";const LAKE_CENTER=new THREE.Vector3(.122,.105,-.056);export const DEFAULT_LAKE_LOGO_VIDEO={enabled:!1,yaw:323.4,tilt:0,roll:0,scale:2.62,stretchY:1.38,offsetX:.02,offsetZ:-.04,height:.009,opacity:.96,filterStrength:.92,contrast:1.32,brightness:1.08,glow:.42,feather:.36,speed:1,tintDeep:"#041426",tintMid:"#124a61",tintFoam:"#e4f6ff",clipBeams:!0,clipRadius:.68};const VERT=`
  varying vec2 vUv;
  varying vec3 vWorld;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorld = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`,FRAG=`
  precision highp float;

  uniform sampler2D tVideo;
  uniform float uTime;
  uniform float uReady;
  uniform float uArrival;
  uniform float uLattice;
  uniform float uVideoAspect;
  uniform float uOpacity;
  uniform float uFilterStrength;
  uniform float uContrast;
  uniform float uBrightness;
  uniform float uGlow;
  uniform float uFeather;
  uniform float uZoom;
  uniform vec2  uUvCenter;
  uniform vec3  uTintDeep;
  uniform vec3  uTintMid;
  uniform vec3  uTintFoam;
  uniform vec3  uSun;
  uniform float uSunIntensity;

  varying vec2 vUv;
  varying vec3 vWorld;

  float lvHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float lvNoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(lvHash(i), lvHash(i + vec2(1.0, 0.0)), f.x),
      mix(lvHash(i + vec2(0.0, 1.0)), lvHash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  /* Exact same analytical central lake contour as terrain-pbr-261124.js (prevents bleed onto shore rocks!) */
  float lvLakeBasinR(vec2 p) {
    vec2 q = (p - vec2(0.122, -0.056)) / vec2(1.66, 1.42);
    float r = length(q);
    float ang = atan(q.y, q.x);
    float wobble = 0.085 * sin(ang * 3.0 + 0.7) + 0.055 * cos(ang * 5.0 - 1.2) + 0.035 * sin(ang * 7.0 + 2.4);
    float cove = (lvNoise(p * 1.45 + vec2(3.7, -2.1)) - 0.5) * 0.055;
    return r + wobble + cove;
  }

  float lvLuma(vec2 uv) {
    vec3 c = texture2D(tVideo, clamp(uv, vec2(0.002), vec2(0.998))).rgb;
    return dot(c, vec3(0.2126, 0.7152, 0.0722));
  }

  void main() {
    if (uReady < 0.5 || uOpacity < 0.003 || uLattice > 0.35) discard;

    /* Early-out outside circular disc & outside central lake basin before any video taps */
    float r = length((vUv - 0.5) * 2.0);
    if (r > 1.0) discard;

    float lr = lvLakeBasinR(vWorld.xz);
    float lakeMask = 1.0 - smoothstep(0.76, 0.94, lr);
    if (lakeMask < 0.002) discard;

    /* Subtle animated micro-wave warp harmonizing video ripples with the live alpine lake */
    float n1 = lvNoise(vWorld.xz * 4.6 + vec2(uTime * 0.22, -uTime * 0.16)) - 0.5;
    float n2 = lvNoise(vWorld.xz * 9.2 - vec2(uTime * 0.18, uTime * 0.25)) - 0.5;
    vec2 waveWarp = vec2(n1, n2) * 0.0038 * smoothstep(0.15, 0.85, r);

    /* Aspect-corrected centered UV mapping (keeps full 360-deg emblem & top curl intact inside disc) */
    float invAsp = 1.0 / max(uVideoAspect, 0.5);
    vec2 centered = (vUv - 0.5) * uZoom;
    vec2 vidUv = vec2(uUvCenter.x + centered.x * invAsp, uUvCenter.y + centered.y) + waveWarp;
    if (vidUv.x < 0.002 || vidUv.x > 0.998 || vidUv.y < 0.002 || vidUv.y > 0.998) discard;

    vec3 rawRgb = texture2D(tVideo, vidUv).rgb;
    float vidLuma = dot(rawRgb, vec3(0.2126, 0.7152, 0.0722));
    float vidSat = max(rawRgb.r, max(rawRgb.g, rawRgb.b)) - min(rawRgb.r, min(rawRgb.g, rawRgb.b));

    /* Dual-ring pixel-isotropic local background estimation (100% immune to diagonal sun ramp & calm inner pool!) */
    vec2 r1 = vec2(0.042 * invAsp, 0.042);
    vec2 r2 = vec2(0.135 * invAsp, 0.135);

    /* 6-tap medium ripple ring */
    float midBg = (
      lvLuma(vidUv + vec2( r1.x,  0.0)) +
      lvLuma(vidUv + vec2(-r1.x,  0.0)) +
      lvLuma(vidUv + vec2( r1.x * 0.5,  r1.y * 0.866)) +
      lvLuma(vidUv + vec2(-r1.x * 0.5,  r1.y * 0.866)) +
      lvLuma(vidUv + vec2( r1.x * 0.5, -r1.y * 0.866)) +
      lvLuma(vidUv + vec2(-r1.x * 0.5, -r1.y * 0.866))
    ) * 0.166667;

    /* 8-tap wide sculptural ring (captures full width of the 3D carved vortex shadow wall!) */
    float wideBg = (
      lvLuma(vidUv + vec2( r2.x,  0.0)) +
      lvLuma(vidUv + vec2(-r2.x,  0.0)) +
      lvLuma(vidUv + vec2( 0.0,   r2.y)) +
      lvLuma(vidUv + vec2( 0.0,  -r2.y)) +
      lvLuma(vidUv + vec2( r2.x * 0.707,  r2.y * 0.707)) +
      lvLuma(vidUv + vec2(-r2.x * 0.707,  r2.y * 0.707)) +
      lvLuma(vidUv + vec2( r2.x * 0.707, -r2.y * 0.707)) +
      lvLuma(vidUv + vec2(-r2.x * 0.707, -r2.y * 0.707))
    ) * 0.125;

    float localBg = midBg * 0.35 + wideBg * 0.65;
    float relief = (vidLuma - localBg) * 2.55 * uContrast;
    float ripple = clamp((vidLuma - midBg) * 3.4 * uContrast, -0.45, 0.55);

    /* Balanced 360-degree crest foam + carved vortex trough shadow extraction */
    float foamLocal = smoothstep(0.010, 0.145, (vidLuma - localBg) * (0.78 + 0.22 * uContrast));
    float foamAbs = smoothstep(0.75, 0.94, vidLuma) * smoothstep(0.27, 0.09, vidSat) * smoothstep(-0.02, 0.12, vidLuma - wideBg);
    float crest = clamp(max(foamLocal * 0.96, foamAbs * 1.15), 0.0, 1.0);
    float shadow = smoothstep(0.04, 0.52, -relief);

    /* Alpine glacial water optical filter (linear RGB):
       deep sapphire vortex trough -> aerated glacial-teal ripple shoulders -> gleaming ice-white foam crests */
    vec3 filtered = mix(uTintMid * 0.42, uTintDeep, shadow * 0.90);
    float ripLit = clamp(ripple, 0.0, 1.0);
    filtered = mix(filtered, uTintMid * 1.45, ripLit * 0.68);
    filtered = mix(filtered, uTintFoam, crest * 0.92);

    /* Crisp sunlit specular sparkle & icy sheen on highest curling wave crests */
    float sunGain = clamp(uSunIntensity * 0.62, 0.55, 1.45);
    filtered += (uTintFoam * 0.88 + vec3(0.12, 0.22, 0.28)) * pow(crest, 1.85) * uGlow * sunGain;

    /* Natural cool-graded footage path for smooth uFilterStrength blending */
    vec3 vidLin = pow(max(rawRgb, vec3(0.0)), vec3(2.2));
    vec3 rawGraded = vidLin * vec3(0.18, 0.42, 0.54) * (0.72 + crest * 1.35) * (1.0 - shadow * 0.58);
    vec3 col = mix(rawGraded, filtered, clamp(uFilterStrength, 0.0, 1.0)) * uBrightness;

    /* Organic ripple-broken outer feather (keeps 100% of the top wave curl & bottom rim intact!) */
    float edgeWobble = (n1 * 0.055 + n2 * 0.028);
    float innerStop = clamp(0.97 - uFeather, 0.35, 0.86);
    float radMask = 1.0 - smoothstep(innerStop, 0.985, r + edgeWobble);

    /* Signal-driven optical alpha: ONLY sculpted wave troughs, aerated ripples & white crests appear
       while calm surrounding video water dissolves cleanly to 0 -> 100% ZERO circular sticker! */
    float signalMask = clamp(crest * 1.18 + shadow * 0.94 + abs(ripple) * 0.48, 0.0, 1.0);

    /* Respect opening arrival animation & monochrome-to-color handoff */
    float arriveA = smoothstep(0.22, 0.92, uArrival);
    float gray = dot(col, vec3(0.2126, 0.7152, 0.0722));
    col = mix(vec3(gray), col, smoothstep(0.12, 0.93, uArrival));

    float alpha = clamp(radMask * signalMask * lakeMask * uOpacity * arriveA, 0.0, 0.98);
    if (alpha < 0.004) discard;

    /* Gentle filmic rolloff preserving sparkling ice-white foam detail */
    col = col / (1.0 + col * 0.14);

    gl_FragColor = vec4(col, alpha);
    #include <colorspace_fragment>
  }
`;export function createLakeLogoVideo(atlas,studio,options={}){const cfg={...DEFAULT_LAKE_LOGO_VIDEO,...options.config||{}},videoUrl=new URL("../../../../media/logo.mp4",import.meta.url).href,video=document.createElement("video");video.crossOrigin="anonymous",video.loop=!0,video.muted=!0,video.defaultMuted=!0,video.playsInline=!0,video.setAttribute("playsinline",""),video.setAttribute("webkit-playsinline",""),video.preload="none",video.playbackRate=Math.max(.05,+cfg.speed||1);let srcAssigned=!1;const ensureLoaded=()=>{srcAssigned||(srcAssigned=!0,video.preload="auto",video.src=videoUrl,video.load())},texture=new THREE.VideoTexture(video);texture.minFilter=THREE.LinearFilter,texture.magFilter=THREE.LinearFilter,texture.generateMipmaps=!1,texture.wrapS=THREE.ClampToEdgeWrapping,texture.wrapT=THREE.ClampToEdgeWrapping,texture.colorSpace=THREE.NoColorSpace;const uniforms={tVideo:{value:texture},uTime:atlas.uniforms.uTime,uReady:{value:0},uArrival:studio.uniforms.uArrival,uLattice:atlas.uniforms.uLattice||{value:0},uVideoAspect:{value:1280/720},uOpacity:{value:cfg.opacity},uFilterStrength:{value:cfg.filterStrength},uContrast:{value:cfg.contrast},uBrightness:{value:cfg.brightness},uGlow:{value:cfg.glow},uFeather:{value:cfg.feather},uZoom:{value:1.04},uUvCenter:{value:new THREE.Vector2(.454,.502)},uTintDeep:{value:new THREE.Color(cfg.tintDeep)},uTintMid:{value:new THREE.Color(cfg.tintMid)},uTintFoam:{value:new THREE.Color(cfg.tintFoam)},uSun:atlas.uniforms.uSun,uSunIntensity:studio.uniforms.uSunIntensity};let ready=!1;const markReady=()=>{video.videoWidth>0&&video.videoHeight>0&&(uniforms.uVideoAspect.value=video.videoWidth/video.videoHeight,ready=!0,uniforms.uReady.value=1)},tryPlay=()=>{cfg.enabled&&(ensureLoaded(),!options.reducedMotion&&video.paused&&video.play().catch(()=>{}))};video.addEventListener("loadedmetadata",()=>{if(markReady(),options.reducedMotion)try{video.currentTime=1.6}catch{}else tryPlay()}),video.addEventListener("loadeddata",()=>{markReady(),tryPlay()}),video.addEventListener("canplay",()=>{markReady(),tryPlay()});const unlockPlay=()=>{tryPlay()};window.addEventListener("pointerdown",unlockPlay,{passive:!0}),window.addEventListener("keydown",unlockPlay,{passive:!0}),tryPlay();const geometry=new THREE.PlaneGeometry(1,1,20,20),material=new THREE.ShaderMaterial({uniforms,vertexShader:VERT,fragmentShader:FRAG,transparent:!0,depthTest:!0,depthWrite:!1,side:THREE.DoubleSide,blending:THREE.NormalBlending,toneMapped:!1});material.userData.handlesArrival=!0;const mesh=new THREE.Mesh(geometry,material);mesh.name="Lake Logo Video Plane",mesh.frustumCulled=!1,mesh.renderOrder=7;const pivot=new THREE.Group;pivot.name="Lake Logo Video Pivot",pivot.add(mesh);const group=new THREE.Group;group.name="Lake Logo Video Group",group.add(pivot);const center=atlas.lake?.center?atlas.lake.center.clone():LAKE_CENTER.clone();function apply(){const on=!!cfg.enabled;group.visible=on;const s=Math.max(.4,+cfg.scale||2.62),sy=Math.max(.5,+cfg.stretchY||1.38),tiltRad=THREE.MathUtils.degToRad(+cfg.tilt||0),tiltLift=.5*s*sy*Math.abs(Math.sin(tiltRad));group.position.set(center.x+(+cfg.offsetX||0),.105+Math.max(.002,+cfg.height||.009)+tiltLift,center.z+(+cfg.offsetZ||0)),group.rotation.set(0,THREE.MathUtils.degToRad(+cfg.yaw||0),0),pivot.rotation.set(-Math.PI*.5+tiltRad,0,THREE.MathUtils.degToRad(+cfg.roll||0)),mesh.scale.set(s,s*sy,1),uniforms.uOpacity.value=THREE.MathUtils.clamp(+cfg.opacity||0,0,1),uniforms.uFilterStrength.value=THREE.MathUtils.clamp(+cfg.filterStrength||0,0,1),uniforms.uContrast.value=THREE.MathUtils.clamp(+cfg.contrast||1,.3,3),uniforms.uBrightness.value=THREE.MathUtils.clamp(+cfg.brightness||1,.2,2.5),uniforms.uGlow.value=THREE.MathUtils.clamp(+cfg.glow||0,0,2),uniforms.uFeather.value=THREE.MathUtils.clamp(+cfg.feather||.36,.1,.92),uniforms.uTintDeep.value.set(cfg.tintDeep||"#041426"),uniforms.uTintMid.value.set(cfg.tintMid||"#124a61"),uniforms.uTintFoam.value.set(cfg.tintFoam||"#e4f6ff");const spd=THREE.MathUtils.clamp(+cfg.speed,0,2.5);on&&ensureLoaded(),on&&!options.reducedMotion&&spd>.01?(video.playbackRate=spd,video.paused&&video.play().catch(()=>{})):video.paused||video.pause()}function getBeamOutline(){if(!cfg.enabled||!cfg.clipBeams)return[];const rx=Math.max(.15,+cfg.clipRadius||.68),rz=rx*Math.max(.6,+cfg.stretchY||1.38)*.9,yaw=THREE.MathUtils.degToRad(+cfg.yaw||0),cy=Math.cos(yaw),sy=Math.sin(yaw),cx=center.x+(+cfg.offsetX||0),cz=center.z+(+cfg.offsetZ||0),ring=[],steps=48;for(let i=0;i<=steps;i++){const a=i/steps*Math.PI*2,lx=Math.cos(a)*rx,lz=Math.sin(a)*rz,wx=cx+lx*cy+lz*sy,wz=cz-lx*sy+lz*cy;ring.push([wx,wz])}return[ring]}function update(){!ready&&video.readyState>=2&&markReady(),ready&&cfg.enabled&&!options.reducedMotion&&(+cfg.speed||0)>.01&&video.paused&&video.play().catch(()=>{}),ready&&video.readyState>=2&&(texture.needsUpdate=!0)}return apply(),{config:cfg,group,mesh,video,texture,uniforms,apply,update,getBeamOutline,dispose(){window.removeEventListener("pointerdown",unlockPlay),window.removeEventListener("keydown",unlockPlay);try{video.pause(),video.removeAttribute("src"),video.load()}catch{}atlas.scene.remove(group),geometry.dispose(),material.dispose(),texture.dispose()}}}