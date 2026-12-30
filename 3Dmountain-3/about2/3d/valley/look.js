/* 山谷的光和調色:和 index3.html 同一組數字(2026-12-29)。U 是這一頁自己的,不會動到別頁 */
import * as THREE from "three";
import { U, GLARE } from "./light.js";
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/* 從山道(0)走到看得到海(1):水、海、天空的顏色慢慢換過去 */
export const uEstuary = { value: 0 }, uSeaCirrus = { value: 0 }, highCloud = { value: null };
const blends = [];
export function seaPalette(source, targets) {
  const out = { ...source };
  for (const [name, to] of Object.entries(targets)) { const from = source[name];
    if (typeof to === "number") { const o = out[name] = { value: from.value }, d = to - from.value; blends.push(k => { o.value = from.value + k * d; }); }
    else { const o = out[name] = { value: from.value.clone() }; blends.push(k => o.value.lerpVectors(from.value, to.value, k)); } }
  return out;
}
export function gradeEstuary(p) { const k = ss(.41, .505, p); uEstuary.value = k; uSeaCirrus.value = .48 + .52 * ss(1, 1.1, p); for (const f of blends) f(k); }
const seaLight = { uSun: U.uSun.value, uAmb: U.uAmb.value, uAir: U.uAir.value, uShade: U.uShade.value, uT: { value: U.uT.value.clone() }, uFog: { value: U.uFog.day.clone() } };
U.uSun.value = 1.27; U.uAmb.value = 1.14; U.uShade.value = .54; U.uAir.value = .405; U.uT.value.set(.58, .92, .52, .52);
U.uLit.dawn.set(1.34, .88, 0, 0); U.uFog.dawn.set(7.5, .042, .90, .69); U.uFog.day.set(19, .0081, .84, .39); U.uHalo.dawn.set(1.0, 8.35, .012, .0175);
U.uSkyUp.dawn.set(.068, .268, .472); U.uSkyMid.dawn.set(.86, .933, .983); U.uSkyLow.dawn.set(.878, .904, .908); U.uHaze.dawn.set(.54, .708, .797); U.uGlow.dawn.set(1.004, .949, .861); GLARE.value = .19;
export const landscape = { ...seaPalette(U, seaLight), uEstuary, uSeaCirrus };
