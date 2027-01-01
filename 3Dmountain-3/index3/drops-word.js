/* 四滴合成一大滴之後，裡面浮出來的 Finnovation 字標（2026-12-28）。
   先畫到一張小畫布，水滴再隔著水把它折射出來，所以任何角度都是清楚的。 */
import * as THREE from "three";
export const SHEET = { w: 736, h: 120 };
const PATHS = [
  "M25.22,59.47h19.68v5.97h-12.39v26.25h-7.29v-32.22Z", "M56.68,61.79c0,2.02-1.49,3.63-3.91,3.63-2.3,0-3.79-1.61-3.78-3.63,0-2.08,1.52-3.64,3.85-3.64s3.81,1.56,3.84,3.64ZM49.19,91.68v-23.39h7.28v23.39h-7.28Z", null, null,
  "M141.35,79.75c0,8.55-6.05,12.46-12.33,12.46-6.8,0-12.08-4.5-12.08-12.05s4.98-12.4,12.5-12.4,11.91,4.93,11.91,11.99ZM124.44,79.99c0,3.99,1.69,7.02,4.79,7.02,2.84,0,4.63-2.84,4.63-7.06,0-3.45-1.33-7-4.63-7-3.47,0-4.79,3.57-4.79,7.03Z",
  "M150.84,68.29l3.15,10.88c.57,1.97.97,3.82,1.34,5.69h.15c.36-1.93.76-3.68,1.29-5.69l3-10.88h7.65l-8.71,23.39h-7.26l-8.5-23.39h7.89Z",
  "M183.72,91.68l-.43-2.33h-.15c-1.53,1.86-3.91,2.85-6.68,2.85-4.76,0-7.56-3.42-7.56-7.16,0-6.09,5.45-8.98,13.73-8.97v-.3c0-1.24-.67-3.02-4.28-3.01-2.38,0-4.89.81-6.45,1.75l-1.34-4.66c1.63-.93,4.82-2.1,9.09-2.1,7.79,0,10.25,4.6,10.25,10.1v8.16c0,2.23.12,4.35.37,5.67h-6.55ZM182.84,80.62c-3.83-.02-6.78.9-6.78,3.69,0,1.88,1.23,2.8,2.89,2.8,1.78,0,3.29-1.19,3.76-2.69.11-.38.14-.83.14-1.24v-2.56Z",
  "M203.37,61.62v6.67h5.23v5.36h-5.23v8.48c0,2.82.7,4.12,2.87,4.12.94,0,1.66-.1,2.16-.22l.06,5.52c-.94.34-2.67.63-4.71.63-2.35,0-4.31-.82-5.48-2.03-1.35-1.38-2.01-3.61-2.01-6.93v-9.57h-3.11v-5.36h3.11v-5.03l7.11-1.65Z", null, null, null,
  "M44.9,68.29v5.79s-10.79.16-12.32,11.14c0,0-1.79-14.65,12.32-16.93Z"];
/* 同樣的字母只存一次：[用哪一個, 往右移多少] */
const N_GLYPH = "M62.28,75.76c0-2.91-.09-5.38-.19-7.47h6.31l.34,3.24h.15c.94-1.51,3.33-3.77,7.23-3.77,4.78,0,8.37,3.19,8.37,10.07v13.85h-7.29v-12.97c0-3.01-1.07-5.08-3.7-5.08-2,0-3.18,1.4-3.69,2.75-.19.46-.26,1.15-.26,1.8v13.5h-7.28v-15.92Z";
const SAME = { 2: [N_GLYPH, 0], 3: [N_GLYPH, 28], 8: [PATHS[1], 163.6], 9: [PATHS[4], 107.61], 10: [N_GLYPH, 191.18] }, MID = [151.6, 75.2], UNIT = 1 / 137;

/* ---------- 字標：SVG 的線直接擠出厚度和斜邊 ---------- */
function shapes(d) {
  const out = []; let s = null, x = 0, y = 0, sx = 0, sy = 0, px = 0, py = 0, last = "";
  for (const [, c, a] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
    const n = (a.match(/-?(?:\d*\.\d+|\d+)/g) || []).map(Number), rel = c === c.toLowerCase(), C = c.toUpperCase(); let i = 0;
    do {
      const ox = rel ? x : 0, oy = rel ? y : 0;
      if (C === "M") { x = ox + n[i++]; y = oy + n[i++]; sx = x; sy = y; s = new THREE.Path(); s.moveTo(x, y); out.push(s); }
      else if (C === "H") { x = ox + n[i++]; s.lineTo(x, y); } else if (C === "V") { y = oy + n[i++]; s.lineTo(x, y); }
      else if (C === "L") { x = ox + n[i++]; y = oy + n[i++]; s.lineTo(x, y); }
      else if (C === "C" || C === "S") { let ax, ay; if (C === "C") { ax = ox + n[i++]; ay = oy + n[i++]; } else { const smooth = last === "C" || last === "S"; ax = smooth ? 2 * x - px : x; ay = smooth ? 2 * y - py : y; } px = ox + n[i++]; py = oy + n[i++]; x = ox + n[i++]; y = oy + n[i++]; s.bezierCurveTo(ax, ay, px, py, x, y); }
      else if (C === "Z") { x = sx; y = sy; s.closePath(); }
      last = C;
    } while (i < n.length);
  }
  const P = out.map(p => p.getPoints(5).map(q => new THREE.Vector2(q.x, -q.y))), area = P.map(p => Math.abs(THREE.ShapeUtils.area(p))), res = [];
  const inside = (q, p) => { let k = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i].y > q.y) !== (p[j].y > q.y) && q.x < (p[j].x - p[i].x) * (q.y - p[i].y) / (p[j].y - p[i].y) + p[i].x) k = !k; return k; };
  P.forEach((p, i) => { const host = P.findIndex((h, j) => j !== i && area[j] > area[i] && inside(p[0], h)); if (host < 0) { const sh = new THREE.Shape(p); sh.holes = P.filter((h, j) => j !== i && area[j] < area[i] && inside(h[0], p)).map(h => new THREE.Path(h)); res.push(sh); } });
  return res;
}
function wordmark() {
  const P = [], N = [], A = []; const mids = [];
  for (let k = 0; k < 12; k++) {
    const [d, dx] = SAME[k] || [PATHS[k], 0], g = new THREE.ExtrudeGeometry(shapes(d), { depth: 4.2, bevelEnabled: true, bevelThickness: 1.5, bevelSize: .75, bevelOffset: -.55, bevelSegments: 2, curveSegments: 1 }), p = g.getAttribute("position"); g.computeBoundingBox(); const bb = g.boundingBox, mx = (bb.min.x + bb.max.x) / 2;
    const n = g.getAttribute("normal"); mids[k] = [(mx + dx - MID[0]) * UNIT, 0];
    for (let i = 0; i < p.count; i++) { P.push((p.getX(i) - mx) * UNIT, (p.getY(i) + MID[1]) * UNIT, (p.getZ(i) - 2.1) * UNIT); N.push(n.getX(i), n.getY(i), n.getZ(i)); A.push(k, k === 11 ? 3 : 0, 0); }
    g.dispose();
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("aP", new THREE.Float32BufferAttribute(A, 3)); g.userData.mids = mids; return g;
}
/* ---------- 字標的材質 ---------- */
const VS = /* glsl */`precision highp float; in vec3 position, normal, aP; uniform mat4 uM[12]; uniform vec4 uAt; out vec3 vN, vP, vL; flat out float vMat;
void main(){ mat4 M=uM[int(aP.x+.5)]; vec4 q=M*vec4(position,1.); vN=mat3(M)*normal; vP=q.xyz; vL=position; vMat=aP.y; float f=1./(1.-q.z*.16); gl_Position=vec4(uAt.xy+q.xy*f*uAt.zw,-q.z*.3,1.); }`;
const FS = (GLASS, HEAD) => /* glsl */`${HEAD} ${GLASS}
in vec3 vN, vP, vL; flat in float vMat; out vec4 o; uniform mat3 uEye;
vec3 see(vec3 d,float b){ d=uEye*d; vec3 m=lay(d,uSB.w,uAz.y,b); if(uLay.x<.999)m=mix(lay(d,uSA.w,uAz.x,b),m,uLay.x); return m*m; }
void main(){
  vec3 N=normalize(vN); if(!gl_FrontFacing)N=-N; vec3 V=normalize(vec3(-vP.xy*.42,1.)), R=reflect(-V,N); float nv=clamp(dot(N,V),0.,1.), high=smoothstep(-.75,.75,vL.y*4.2), up=.5+.5*N.y;
  vec3 K=normalize(vec3(-.46,.72,.62)); float key=smoothstep(-.30,1.,dot(N,K));
  vec3 body=vMat>2.5?mix(vec3(.16,.62,1.),vec3(.40,.86,1.),high):mix(vec3(.52,.68,.82),vec3(.92,.98,1.),high);
  vec3 c=body*(see(normalize(vec3(-N.xy*.62-vP.xy*.25,-1.)),2.4)+mix(vec3(.05,.10,.16),vec3(.30,.37,.44),up)+key*key*vec3(.74,.73,.70)); c*=1.-.46*pow(1.-nv,1.5);
  float rim=pow(1.-nv,2.8);
  c+=see(R*vec3(1.,1.,-1.),2.2)*(.04+.90*pow(1.-nv,3.6))*1.35+mix(vec3(.22,.56,.88),vec3(.62,.88,1.),high)*rim*.22+vec3(1.)*pow(max(dot(N,normalize(K+V)),0.),140.)*1.15;
  c=vMat<2.5?c*1.18+vec3(.08,.10,.11):c*1.30+vec3(.02,.15,.26);   /* F 中間那一片藍也要夠亮，才讀得出是 F */ o=vec4(sqrt(clamp(c,0.,1.)),1.);
}`;

export function createWord(renderer, { GLASS, HEAD, uniforms, samples = 4 }) {
  const { w, h } = SHEET, rt = new THREE.WebGLRenderTarget(w, h, { samples, depthBuffer: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, colorSpace: THREE.NoColorSpace });
  const Mw = Array.from({ length: 12 }, () => new THREE.Matrix4()), eye = new THREE.Matrix3(), geo = wordmark(), mids = geo.userData.mids;
  const B = new THREE.Mesh(geo, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, forceSinglePass: true, vertexShader: VS, fragmentShader: FS(GLASS, HEAD), uniforms: { ...uniforms, uM: { value: Mw }, uAt: { value: new THREE.Vector4(0, 0, .94, .94 * w / h) }, uEye: { value: eye } } }));
  B.frustumCulled = false; const scene = new THREE.Scene(), cam = new THREE.Camera(), old = new THREE.Color(); scene.add(B);
  const e = new THREE.Euler(), G = new THREE.Matrix4(), v = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), pose = (out, x, y, z, rx, ry, rz, k = 1) => out.compose(v.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), s.set(k, k, k));
  let lastYaw = 1e9, lastInk = -1, lastLayX = -1, lastE0 = 1e9, lastE8 = 1e9;
  /* yaw：字標慢慢轉的角度；ink：出來多少（0–1），0 就完全不畫；姿態與環景未變動時直接複用已烘焙的 4x MSAA 貼圖 */
  function draw({ yaw, ink }) {
    if (ink <= .001) return;
    const layX = uniforms.uLay?.value?.x ?? 0, ee = eye.elements;
    if (Math.abs(yaw - lastYaw) < .002 && Math.abs(ink - lastInk) < .0006 && Math.abs(layX - lastLayX) < .004 && Math.abs(ee[0] - lastE0) < .002 && Math.abs(ee[8] - lastE8) < .002) return;   /* 轉不到千分之二弧度（不到 0.2 點）就沿用上一張 */
    lastYaw = yaw; lastInk = ink; lastLayX = layX; lastE0 = ee[0]; lastE8 = ee[8];
    for (let k = 0; k < 12; k++) { const j = k === 11 ? .6 : k, x = Math.min(1, Math.max(0, (ink * 1.55 - j * .05) / .95)), z = 1 - (1 - x) ** 3; pose(Mw[k], mids[k][0], -.22 * (1 - z), .22 * (1 - z), 0, -(1 - z) * 1.62, 0, .25 + .75 * z); pose(G, 0, 0, 0, 0, yaw, 0); Mw[k].premultiply(G); }
    const keep = renderer.getRenderTarget(), al = renderer.getClearAlpha(), ac = renderer.autoClear; renderer.getClearColor(old); renderer.setClearColor(0, 0); renderer.autoClear = true; renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(keep); renderer.setClearColor(old, al); renderer.autoClear = ac;
  }
  return { rt, texture: rt.texture, draw, eye, scene, cam, dispose() { rt.dispose(); geo.dispose(); B.material.dispose(); } };
}
