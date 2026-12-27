/* 手機的第一幕（2026-12-26）：畫面還是原來那一張，不多畫任何小圖，也不多下載圖。
   和電腦版（pulse.js）同一道長浪，每 7.5 秒從遠處走到眼前：水面往前推再退回去，亮的地方跟著它走，光束、石頭和沙地上的亮紋在同一刻亮起來。
   原來每一點要讀一次水紋圖，現在用算的，省下來的剛好拿去算長浪，所以不比原來重。?act1=0＝原來的光 */
import * as THREE from "three";
const LEVEL = -8, REST = -14, HIGH = 6.17, F = 668, CS = Math.cos(.18), SN = Math.sin(.18), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/* 長浪：0–1，算法和 pulse.js 一樣 */
const SWELL = `float swell(vec2 q){ float a=q.y*.3696+q.x*.07-uPT*.8378+.9*sin(q.x*.19+uPT*.11), e=.5+.5*sin(a), b=.5+.5*sin(q.y*.113-q.x*.05-uPT*.3307); return e*e*(.62+.38*b)+.10*b; }`;
const swellAt = (x, z, t) => { const a = z * .3696 + x * .07 - t * .8378 + .9 * Math.sin(x * .19 + t * .11), e = .5 + .5 * Math.sin(a), b = .5 + .5 * Math.sin(z * .113 - x * .05 - t * .3307); return e * e * (.62 + .38 * b) + .10 * b; };
export function createBreath(gorge, ocean, { reduced = false } = {}) {
  /* top 水面亮暗、web 水面半亮的地方再加（最亮的白紋不再加，才不會糊成一片）、push 水面前後推多遠（公尺）、base 石頭和沙地整片、vein 石頭上原本就亮的紋路、mid 中間那段水 */
  const look = { top: .20, web: 1.15, push: .55, base: .20, vein: .75, mid: .30, beamBeat: .9 };
  const sun = new THREE.Vector3(-.1085, .663, -.741).normalize(), U = { uPT: { value: 0 }, uPS: { value: new THREE.Vector2(sun.x / sun.y, sun.z / sun.y) }, uPA: { value: new THREE.Vector4() }, uPV: { value: 0 }, uPM: { value: 0 } };
  const HEAD = `uniform float uPT, uPV, uPM; uniform vec2 uPS; uniform vec4 uPA; const vec2 FV=vec2(${(1552 / F).toFixed(5)},${(1013 / F).toFixed(5)});\n${SWELL}\n`;
  const PLATE = `vec2 e0 = (vUv - .5) * FV; float hy = e0.y * ${CS.toFixed(6)} + ${SN.toFixed(6)}, hz = e0.y * ${SN.toFixed(6)} - ${CS.toFixed(6)}, open = smoothstep(.27, .43, hy), low = smoothstep(.02, -.16, hy), far, G; vec2 q;
      if (hy > .16) { far = ${HIGH.toFixed(2)} / hy; q = vec2(e0.x, hz) * far + vec2(0., -1.5); } else { far = mix(9., 3.8 / max(-hy, .24), smoothstep(.10, .34, -hy)); q = vec2(e0.x, hz) * far + vec2(0., -1.5) - (${(REST - LEVEL).toFixed(1)} + hy * far) * uPS; }
      G = swell(q);
      /* 水面：兩道短浪晃一晃，加上長浪推過來又退回去 */
      float r1 = sin(q.x * 2.3 + q.y * .9 - uPT * 1.9), r2 = sin(q.y * 1.7 - q.x * 1.2 - uPT * 1.5), go = open * (1. - smoothstep(.90, 1., vUv.y)) / far, sy = uPA.z * sin(q.y * .3696 + q.x * .07 - uPT * .8378) + .075 * r2, sx = .06 * r1;
      vec3 raw = texture2D(tSeaVid, clamp(vUv + vec2(sx + e0.x * sy, hy * sy) * go / FV + vec2(r1, r2) * .0011, .002, .998)).rgb;
      float hl = smoothstep(.28, .70, raw.g), gain = max(1. + (G - .40) * (open * (uPA.x + uPA.y * hl * (1. - hl)) + low * (uPA.w + uPV * hl)) + uPM * (1. - open) * (1. - low), .35);   /* uPM：中間那一段水和光束，整片一起亮暗（一個數字，不用每點算） */
`;
  let mat = null; gorge.scene.traverse(m => { const a = m.material; if (!a?.uniforms?.tSeaVid || !a.fragmentShader.includes("uSeaVidMix") || a.fragmentShader.includes("throughSurface")) return; let f = a.fragmentShader; const i = f.indexOf("vec2 wRip"), j = f.indexOf("vec3 vLin", i), k = "uSeaVidColor) * uSeaVidGain;"; if (i < 0 || j < 0 || !f.includes(k)) throw Error("手機的底圖程式不一樣了");
    f = f.slice(0, i) + PLATE + "      " + f.slice(j); f = f.replace(k, "uSeaVidColor) * uSeaVidGain * gain; fused *= mix(vec3(1.), vec3(.90, .99, 1.04), open * hl);"); const main = f.indexOf("void main()"); a.fragmentShader = f.slice(0, main) + HEAD + f.slice(main); Object.assign(a.uniforms, U); a.needsUpdate = true; mat = a; });
  if (!mat) throw Error("找不到手機的底圖");
  let t = 0, last = null;
  function frame(s) { const now = s.time || 0, dt = last === null ? 0 : clamp(now - last, 0, .1); last = now; if (s.live !== false && !reduced) t += dt; U.uPT.value = t; U.uPA.value.set(look.top, look.web, look.push, look.base); U.uPV.value = look.vein; U.uPM.value = look.mid * (swellAt(0, -9, t) - .40);
    const u = mat.uniforms; if (u.uRiseWave && u.uRiseWindow) { const o = u.uRiseWindow.value, a = (dx, dz, l) => (2 * swellAt(o.x + dx, o.y + dz, t - l) - .75) * look.beamBeat; u.uRiseWave.value.set(a(-1.52, 1.35, .5), a(-.24, .06, 0), a(1.22, -1.04, -.5)); } }
  return { look, U, dark: false, frame, float: () => null, load: async () => { }, letters() { }, warm: async () => { }, get t() { return t; } };
}
