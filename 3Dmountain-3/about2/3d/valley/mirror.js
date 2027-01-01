/* 水面倒影(和 index3 同一套,2026-12-29) */
import * as THREE from "three";
import { U, CAPE } from "./light.js";

/* 水面倒影：把鏡頭翻到水面下（y＝0）再畫一次陸地，依畫質取 20–37%（2026-12-26）
   只有看得到倒影的地方才畫：山道和爬升（p < .476）、回頭看海岸（1.12–1.877）。小幅漂移時，以既有的投影矩陣取樣。
   海、河、草、海鷗不畫進來；別的東西想要倒影，自己寫 object.userData.mirror = true。
   update() 要排在其他東西的 update() 之後、畫主畫面之前。 */
const MIRROR = { tMirror: { value: null }, uMirrorM: { value: new THREE.Matrix4() }, uMirror: { value: 0 } };
const SKY_A = { value: 1 };   /* 天空的透明度：畫倒影時是 0，水就分得出哪裡是陸地、哪裡是天空 */
/* mirrorAt(位置, 斜率, 粗糙度)：rgb＝線性光，a＝那裡是不是陸地。真的水面會把倒影往下拉長，所以上下取兩次 */
const MIRROR_GLSL = /* glsl */`
uniform sampler2D tMirror; uniform mat4 uMirrorM; uniform float uMirror;
vec4 mirrorAt(vec3 P, vec2 slope, float v){
  vec4 c=uMirrorM*vec4(P,1.); vec2 q=c.xy/c.w; vec3 d=P-uCam; float l=length(d.xz); vec2 f=d.xz/l; float up=dot(slope,f), sd=dot(slope,vec2(f.y,-f.x)), w=sqrt(v);
  vec2 o=vec2(sd*.12,up*.36); q+=o*min(1.,14./l+.35); float lod=.88+w*19.; vec2 e=vec2(0.,w*.26);
  vec4 a=textureLod(tMirror,q+e*.2,lod), b=textureLod(tMirror,q+e*1.9,lod+1.), m=a*.55+b*.45; m.rgb*=m.rgb; return vec4(m.rgb,m.a*uMirror); }`;
async function createMirror(ctx) {
  const { renderer, scene, camera } = ctx, cam = new THREE.PerspectiveCamera(), rt = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: true, samples: 0, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true }), M = MIRROR.uMirrorM.value, S = ctx.tier === "low" ? .20 : ctx.tier === "mid" ? .285 : .37;
  rt.texture.colorSpace = THREE.NoColorSpace; MIRROR.tMirror.value = rt.texture; cam.matrixAutoUpdate = true; cam.layers.enable(2);
  const E = new THREE.Vector3(), T = new THREE.Vector3(), size = new THREE.Vector2(), pl = new THREE.Plane(), c4 = new THREE.Vector4(), q4 = new THREE.Vector4(), bias = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1), last = new THREE.Matrix4(), off = [];
  let stamp=-1, prevLight=-1, ok=false, reused=false; const lens=new THREE.Matrix4();
  const top = o => { let r = 0; o.traverse(k => { if (k.isMesh || k.isPoints || k.isLine) r = Math.max(r, k.renderOrder); }); return r; }, sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  function draw() {
    renderer.getDrawingBufferSize(size); const w = Math.max(4, Math.round(size.x * S)), h = Math.max(4, Math.round(size.y * S)); if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
    camera.getWorldPosition(E); camera.getWorldDirection(T); cam.up.set(0, 1, 0); cam.position.set(E.x, -E.y, E.z); cam.lookAt(E.x + T.x, -E.y - T.y, E.z + T.z); cam.updateMatrixWorld(); cam.projectionMatrix.copy(camera.projectionMatrix);
    M.copy(bias).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    /* 近平面斜切在水面上：水底下的石頭不會跑進倒影 */
    pl.setComponents(0, 1, 0, .02).applyMatrix4(cam.matrixWorldInverse); c4.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); const e = cam.projectionMatrix.elements; q4.set((Math.sign(c4.x) + e[8]) / e[0], (Math.sign(c4.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); c4.multiplyScalar(2 / c4.dot(q4)); e[2] = c4.x; e[6] = c4.y; e[10] = c4.z + 1; e[14] = c4.w; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    off.length = 0; for (const o of scene.children) if (o.visible && !(o.userData.mirror ?? top(o) < 3)) { off.push(o); o.visible = false; }
    const old = renderer.getRenderTarget(), ex = U.uCam.value.x, ey = U.uCam.value.y, ez = U.uCam.value.z; U.uCam.value.copy(cam.position); SKY_A.value = 0;
    renderer.setRenderTarget(rt); if (!renderer.autoClear) renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(old);
    U.uCam.value.set(ex, ey, ez); SKY_A.value = 1; for (const o of off) o.visible = true; ok = true;
  }
  return { object: null, ready: Promise.resolve(), cam, update(f) {
    const p = f.q ?? f.p, k = 1 - sm(CAPE.away - 9, CAPE.away - 2, f.pose?.u ?? 0); MIRROR.uMirror.value = k; if (f.stage === "under" || f.stage === "earth" || k <= 0) { ok = false; return; }
    // 鏡面有自己的投影矩陣。用位移、視角及焦距控制重投影誤差；
    // 以反射紋理的模糊半徑作上限，前進中至多沿用一格，入水與切鏡立即更新。
    const a = last.elements, b = camera.matrixWorld.elements;
    const dx=b[12]-a[12], dy=b[13]-a[13], dz=b[14]-a[14];
    const travel2=dx*dx+dy*dy+dz*dz;
    const turn=Math.abs(a[8]-b[8])+Math.abs(a[9]-b[9])+Math.abs(a[10]-b[10]);
    const L=lens.elements, F=camera.projectionMatrix.elements;
    const zoom=Math.abs(L[0]-F[0])+Math.abs(L[5]-F[5])+Math.abs(L[8]-F[8])+Math.abs(L[9]-F[9]);
    const age=f.time-stamp;
    const stillView=travel2<.0004 && turn<.002 && zoom<.0005;
    // 手機依鏡面實際像素密度換算位移誤差，上限一幀；轉彎、變焦、入水仍用原門檻。
    const tolerance=(p < .50 ? .151 : .27)*Math.min(1,1080/Math.max(1,renderer.domElement.height))*(ctx.phone ? .37/S : 1);
    const tracking=travel2<tolerance*tolerance && turn<.017 && zoom<.006;
    if(ok && age>0 && Math.abs(prevLight-U.uDay.value)<.007){
      if(stillView && age<(f.rest ? .105 : .048)) return;
      if(tracking && age<.024 && !reused && !f.wet && (p<.33 || p>.4)) {reused=true;return;}
    }
    reused=false; stamp=f.time; prevLight=U.uDay.value; last.copy(camera.matrixWorld); lens.copy(camera.projectionMatrix); draw();
  }, resize(){ ok=false; }, dispose() { rt.dispose(); } };
}
export { MIRROR, SKY_A, MIRROR_GLSL, createMirror };
