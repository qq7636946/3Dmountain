/* 峽谷新樣式：帶路的水滴（2026-12-24）
   一顆玻璃水滴沿著河走：先在河上帶路、進湖，再從湖流去每一條策略，最後往海。
   位置只由路程決定（往回滾就原路退回）；直接跳站時，另外走「現在的位置 → 湖 → 那一站」。 */
import * as THREE from "three";
const V3 = THREE.Vector3, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, smooth = t => t * t * t * (t * (t * 6 - 15) + 10);
export const RIVER_ID = { A: 0, B: 64, C: 128, D: 192, T: 255 };

export function createDrop({ land, COMMON, LIGHT, FOGU, LU }) {
  const { scene, info, U, landU, waterU, heightAt } = land, LAKE = [info.lake.x + .5, info.lake.z];
  /* 每條河等距取點，s：0 上游 → 1 湖邊（T：0 湖邊 → 1 海） */
  const M = 360, R = {}; for (const k in info.rivers) { const c = new THREE.CatmullRomCurve3(info.rivers[k].map(p => new V3(p[0], 0, p[1]))); c.arcLengthDivisions = 1200; R[k] = c.getSpacedPoints(M).map(p => [p.x, p.z]); }
  const at = (k, s) => { const f = clamp(s) * M, i = Math.min(M - 1, f | 0), a = R[k][i], b = R[k][i + 1], t = f - i; return [mix(a[0], b[0], t), mix(a[1], b[1], t)]; };
  const near = (k, x, z) => { let b = 1e9, o = 0; R[k].forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - z); if (d < b) { b = d; o = i; } }); return o / M; };
  const sOfZ = z => { let b = 1e9, o = 0; R.B.forEach((p, i) => { const d = Math.abs(p[1] - z); if (d < b) { b = d; o = i; } }); return o / M; };

  /* 一段路：一串 [x, z, 河, s]，依長度均勻走 */
  const road = pts => { const acc = [0]; for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const L = acc[acc.length - 1] || 1e-6; let j = 0; return { L, at(u, o) { const d = clamp(u) * L; j = Math.min(j, pts.length - 2); while (j > 0 && acc[j] > d) j--; while (j < pts.length - 2 && acc[j + 1] < d) j++; const a = pts[j], b = pts[j + 1], t = clamp((d - acc[j]) / Math.max(1e-6, acc[j + 1] - acc[j])); o.x = mix(a[0], b[0], t); o.z = mix(a[1], b[1], t); o.k = t < .5 ? a[2] : b[2]; o.s = a[2] === b[2] ? mix(a[3], b[3], t) : t < .5 ? a[3] : b[3]; o.up = b[3] < a[3]; return o; } }; };
  const run = (k, s0, s1) => { const n = Math.max(2, Math.ceil(Math.abs(s1 - s0) * M / 3)), o = []; for (let i = 0; i <= n; i++) { const s = mix(s0, s1, i / n), p = at(k, s); o.push([p[0], p[1], k, s]); } return o; };
  /* 停的地方：河 k、河上的 s、最後離開河走到的點 */
  const spot = (k, x, z) => ({ k, s: near(k, x, z), x, z });
  const lake = { k: "", s: 1, x: LAKE[0], z: LAKE[1] }, end = p => p.k ? [p.x, p.z, p.k, p.s] : [LAKE[0], LAKE[1], "", 1];
  function between(a, b) { /* 從一個地方到另一個地方，中間一定經過湖 */
    if (a.k && a.k === b.k && !a.off && !b.off) return road([[...at(a.k, a.s), a.k, a.s], ...run(a.k, a.s, b.s), [...at(b.k, b.s), b.k, b.s]]);
    const o = [end(a)]; if (a.k) o.push(...run(a.k, a.s, a.k === "T" ? 0 : 1)); o.push(end(lake)); if (b.k) o.push(...run(b.k, b.k === "T" ? 0 : 1, b.s)); o.push(end(b));
    for (let g = 0; g < 2; g++) for (let i = 1; i < o.length - 1; i++) { o[i] = [(o[i - 1][0] + o[i][0] * 2 + o[i + 1][0]) / 4, (o[i - 1][1] + o[i][1] * 2 + o[i + 1][1]) / 4, o[i][2], o[i][3]]; } return road(o); }

  /* 全程的表：路程 → 位置 */
  const P = { ai: spot("A", -66, 2), public: spot("D", 62, -38), private: spot("C", 68, 42), derivatives: spot("B", 7, 37) }; for (const k in P) { const q = at(P[k].k, P[k].s); P[k].x = q[0]; P[k].z = q[1]; } /* 水滴停在離那一站最近的河面上，不上岸 */
  const HEAD = [[0, 116], [.055, 98], [.1, 77], [.15, 49], [.22, 41], [.29, 31], [.36, 8], [.41, -10]].map(([p, z]) => [p, sOfZ(z)]);
  const sHead = p => { let i = 0; while (i < HEAD.length - 2 && p > HEAD[i + 1][0]) i++; const m = j => { if (j <= 0 || j >= HEAD.length - 1) { const a = HEAD[Math.max(0, j - 1)], b = HEAD[Math.min(HEAD.length - 1, j + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); } const a = (HEAD[j][1] - HEAD[j - 1][1]) / (HEAD[j][0] - HEAD[j - 1][0]), b = (HEAD[j + 1][1] - HEAD[j][1]) / (HEAD[j + 1][0] - HEAD[j][0]); return a * b <= 0 ? 0 : 2 * a * b / (a + b); }; const a = HEAD[i], b = HEAD[i + 1], h = b[0] - a[0], t = clamp((p - a[0]) / h), t2 = t * t, t3 = t2 * t; return a[1] * (2 * t3 - 3 * t2 + 1) + m(i) * h * (t3 - 2 * t2 + t) + b[1] * (3 * t2 - 2 * t3) + m(i + 1) * h * (t3 - t2); };
  const toLake = road([...run("B", HEAD[HEAD.length - 1][1], 1), end(lake)]), LEG = [[.41, .53, toLake], [.56, .66, between(lake, P.ai)], [.66, .74, between(P.ai, P.public)], [.74, .82, between(P.public, P.private)], [.82, .9, between(P.private, P.derivatives)], [.9, .955, between(P.derivatives, lake)], [.955, 1, road([end(lake), ...run("T", 0, .72)])]];
  const N = 2000, T = Array.from({ length: N + 1 }, (_, i) => { const p = i / N, o = {}; if (p <= .41) { const s = sHead(p), q = at("B", s); return { x: q[0], z: q[1], k: "B", s, up: false }; } let l = LEG[0]; for (const e of LEG) if (p >= e[0]) l = e; const last = l[0] === .955, t = clamp((p - l[0]) / (l[1] - l[0])); return { ...l[2].at(last ? t * t * .3 + t * .7 : smooth(clamp(t * 1.12)), o) }; });
  const spotOf = p => { for (const [k, v] of [["ai", .66], ["public", .74], ["private", .82], ["derivatives", .9]]) if (Math.abs(p - v) < .02) return P[k]; if (p > .5 && p < .6 || p > .945 && p < .965) return lake; const o = T[Math.round(clamp(p) * N)]; return o.k ? { k: o.k, s: o.s, x: o.x, z: o.z } : lake; };

  /* ---------- 畫 ---------- */
  const seg = 56, pos = [0, 0, 0], ix = []; for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2; pos.push(Math.cos(a), Math.sin(a), 0); if (i < seg) ix.push(0, i + 1, i + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix);
  const u = { ...LU, uC: { value: new V3() }, uR: { value: .3 }, uSq: { value: new THREE.Vector2(1, 1) }, uA: { value: 1 }, colT: landU.colT, shT: landU.shT, uDeep: waterU.uDeep, uFlowC: waterU.uFlowC };
  const m = new THREE.Mesh(g, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: u,
    vertexShader: COMMON + `in vec3 position; uniform mat4 projectionMatrix; uniform vec3 uCam, uC; uniform float uR; uniform vec2 uSq; out vec2 q; out vec3 X, Y, Z; uniform mat4 viewMatrix; void main(){ q=position.xy; Z=normalize(uCam-uC); X=normalize(cross(vec3(0.,1.,0.),Z)); Y=cross(Z,X); vec3 p=uC+(X*q.x*uSq.x+Y*q.y*uSq.y)*uR; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: COMMON + FOGU + LIGHT + `in vec2 q; in vec3 X, Y, Z; out vec4 C; uniform vec3 uC, uDeep, uFlowC; uniform float uR; uniform sampler2D colT, shT;
vec3 env(vec3 d){ vec3 p=uC+d*uR*1.2; float s=max(uR*1.6,.4); for(int i=0;i<13;i++){ p+=d*s; s*=1.38; if(abs(p.z)>HALF||p.y>16.) break; float h=texture(hT,huv(p.xz)).r*uRelief; if(p.y<max(h,0.)){ if(h<0.){ vec3 r=vec3(d.x,abs(d.y),d.z); return mix(uDeep*1.6,skyAt(r),.12+.6*pow(1.-abs(d.y),4.)); } float k=mix(textureLod(shT,iuv(p.xz),1.).r,textureLod(shT,iuv(p.xz),1.).g,uDay); return textureLod(colT,iuv(p.xz),2.).rgb*(uSunCool*uSun*k*1.5+uSkyUp*.55); } } return skyAt(d); }
void main(){ float r2=min(dot(q,q),.9995); vec3 n=normalize(X*q.x+Y*q.y+Z*sqrt(1.-r2)), V=Z, R=reflect(-V,n), t=refract(-V,n,1./1.33); vec3 b=n-t*2.*dot(t,n); vec3 o=refract(t,-normalize(b),1.33); if(dot(o,o)<.01) o=reflect(t,-normalize(b));
 float F=.03+.97*pow(1.-max(dot(n,V),0.),4.2); vec3 c=mix(env(o)*vec3(.90,.97,1.0),env(R),F); float s=max(dot(R,uSunDir),0.); c+=mix(uSunCool,uSunWarm,.35)*(pow(s,420.)*9.+pow(s,40.)*.35)*uSun; c+=uFlowC*(.05+.30*pow(r2,3.)*(.5-.5*n.y)); c+=vec3(1.)*pow(max(dot(normalize(vec3(-.45,.62,0.)+vec3(0.)),vec3(q,0.)),0.),14.)*.55*(1.-uDay*.3); float a; c=hazeOn(c,uC,a); C=vec4(c,distance(uCam,uC)); }` }));
  m.frustumCulled = false; m.renderOrder = 2.5; m.name = "drop"; scene.add(m);

  const now = { x: 0, z: 0, k: "B", s: 0, up: false }, prev = new V3(), v = new V3(); let hop = null, y = .3, speed = 0, first = true;
  return { mesh: m, now, places: P, table: T, spotOf,
    /* 直接跳站 */
    jump(pTo) { const a = now.k && !P_OFF(now) ? { k: now.k, s: now.s, x: now.x, z: now.z } : { k: "", s: 1, x: now.x, z: now.z }; const near_ = Object.values(P).find(e => Math.hypot(e.x - now.x, e.z - now.z) < 3); hop = { r: between(near_ || (a.k ? a : lake), spotOf(pTo)), u: 0 }; },
    /* p 路程、k 直接跳站時的進度（null＝沒有在跳） */
    update(cam, p, time, dt, k, show = 1) {
      if (hop && k == null) hop = null; if (hop) hop.r.at(smooth(clamp(k * 1.05)), now); else { const f = clamp(p) * N, i = Math.min(N - 1, f | 0), a = T[i], b = T[i + 1], t = f - i; now.x = mix(a.x, b.x, t); now.z = mix(a.z, b.z, t); now.k = a.k; now.s = a.k === b.k ? mix(a.s, b.s, t) : a.s; now.up = a.up; }
      v.set(now.x, 0, now.z); const d = cam.position.distanceTo(v), r = clamp(d * .0118, .2, 1.45) * show, gy = Math.max(0, heightAt(now.x, now.z)) * U.uRelief.value, wet = gy < .02; const ty = gy + r * (wet ? .92 : 1.35); y = first ? ty : mix(y, ty, 1 - Math.exp(-dt * 9)); y = Math.max(y, gy + r * .8);
      const sp = first ? 0 : prev.distanceTo(v) / Math.max(dt, .004) / Math.max(r, .01); speed = mix(speed, Math.min(sp, 40), 1 - Math.exp(-dt * 6)); prev.copy(v); first = false;
      const br = Math.sin(time * 1.7) * .025, st = Math.min(.16, speed * .006); u.uC.value.set(now.x, y + Math.sin(time * 1.15) * r * .10, now.z); u.uR.value = r; u.uSq.value.set(1 + st * .8 - br, 1 - st * .5 + br); m.visible = show > .01;
      waterU.uDropP.value.set(now.x, now.z, Math.max(r, .01), wet ? show : 0); waterU.uTrail.value.set(now.k ? RIVER_ID[now.k] : -100, now.s, (now.up ? -1 : 1) * .16, show * clamp(.35 + speed * .05)); return m; },
    screen(cam, W, H, o) { v.copy(u.uC.value).project(cam); o.x = (v.x * .5 + .5) * W; o.y = (-v.y * .5 + .5) * H; o.r = u.uR.value; o.ok = v.z < 1; return o; } };
}
const P_OFF = n => !n.k;
