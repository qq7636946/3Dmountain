/* 山谷地圖・湖心（2026-12-24）
   四股光同時走到湖心：交會的地方最亮，水面跟著推出很淡的水波。水波和河裡的節奏是同一個鐘，光到了，波才出去。
   一片平躺在水面上的方形，只畫湖心附近；沒有另外的貼圖。 */
export function createHeart({ THREE, group, uniforms, level = .105, at = [.1218, -.0564] }) {
  const u = { uBeat: uniforms.uBeat, uRiver: uniforms.uRiver, uRun: uniforms.uRun, uTime: uniforms.uTime, uCore: { value: 1 }, uWave: { value: 1 }, uAxis: { value: new THREE.Vector4(.793, .609, -.906, .423) } };
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(3, 3).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    vertexShader: `varying vec2 vP;varying vec3 vW;void main(){vP=position.xz;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `uniform float uBeat,uTime,uCore,uWave;uniform vec4 uRiver,uRun[2],uAxis;varying vec2 vP;varying vec3 vW;
      float pulse(float r){float a=sin(r*2.15+uBeat),b=sin(r*3.70+uBeat*1.63+1.7);return 1.+.26*a+.17*b+.10*a*b;}
      void main(){float r=length(vP);if(r>1.48)discard;float ang=atan(vP.y,vP.x);
        float all=dot(uRiver,vec4(.25)),run=0.;for(int i=0;i<2;i++)if(uRun[i].w>0.&&uRun[i].x>3.5)run+=uRun[i].w;
        float p=pulse(0.),on=all*p*p+run*.6;
        /* 湖心：小而亮的一點，外面一層柔光，沿著兩股光的方向拉長一點 */
        float a=abs(dot(vP,vec2(-uAxis.y,uAxis.x))),b=abs(dot(vP,vec2(-uAxis.w,uAxis.z))),along=exp(-a*a*90.)+exp(-b*b*90.);
        float core=exp(-r*r*420.),halo=1./(1.+r*r*20.);halo*=halo;float soft=halo*.42+along*halo*.22;
        /* 水波：光到湖心的那一下，水面推出細細幾圈，越走越遠、越淡；朝著光的那幾段比較亮 */
        float f=fract((uBeat*1.63+.129)/6.28318),front=.06+1.25*pow(f,.82),wide=.05+.11*f,x=(r*(1.+.012*sin(ang*3.+.7)+.008*sin(ang*7.+2.))-front)/wide;
        float lit=.30+.70*max(exp(-a*a*5.),exp(-b*b*5.)),ring=exp(-x*x)*pow(.5+.5*sin(r*74.-uBeat*9.),3.)*lit*smoothstep(0.,.10,f)*pow(1.-f,1.4);
        vec3 c=vec3(.88,.98,1.)*core*1.0*uCore*on+vec3(.10,.40,.56)*soft*uCore*on+vec3(.16,.42,.54)*ring*.26*uWave;
        gl_FragColor=vec4(c,1.);}` }));
  mesh.position.set(at[0], level + .0035, at[1]); mesh.renderOrder = 4; mesh.name = 'Heart'; group.add(mesh);
  return { mesh, uniforms: u, update() {}, dispose() { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); } };
}
