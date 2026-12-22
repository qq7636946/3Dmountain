/* Phones with html[data-phone-lite]: the scene under water is one picture and the LOGO's own canvas (phone-pics.js, phone-logo.js).
   This file stands in for rise.js's WebGL parts: dg-scene.js, waterline.js, opening-shot.js and dg-dive.js. Nothing is drawn here.
   What stays is the way up: the depths of the stations and the clock between them, the same sums as in waterline.js and dg-dive.js, so S.p, S.g and
   S.gOpen (711.6) run as before. If the descent or the crossing height changes there, change it here too. ?phoneLite=0 = the real scene. */
import * as THREE from "three";
const clamp01 = (v) => Math.max(0, Math.min(1, v)), none = () => {}, soon = async () => {};
/* opening-shot.js */
export const openingShot = { pitch: 0, sun: [0, 1, 0], edges: null };
/* waterline.js */
export function smoothstep(a, b, v) {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
}
export function crossingHeight(progress, airHeight, joinHeight, joinTangent) {
  const t = clamp01(progress), t2 = t * t, t3 = t2 * t, tangent = Math.max(3 * (joinHeight - airHeight), Math.min(0, joinTangent));
  return airHeight * (1 - 3 * t2 + 2 * t3) + joinHeight * (3 * t2 - 2 * t3) + tangent * (t3 - t2);
}
export function sampleWaterline(height) {
  const depth = -height;
  return { height, immersion: smoothstep(-.8, 1.2, depth), proximity: smoothstep(-.72, -.14, depth) * (1 - smoothstep(.19, .72, depth)), oceanOpacity: smoothstep(-.86, -.53, depth), blend: smoothstep(-.54, .7, depth), fullyUnder: depth >= .86, ceilingLook: smoothstep(-.36, .9, depth) };
}
export const advanceAtHeight = (height) => 1.5 * smoothstep(-.46, 4.4, -height);
export const underwaterPitch = (depth) => .32 + (.18 - .32) * smoothstep(3.9, 11, depth);
export const canyonWaterEdges = () => null;
/* frames: Infinity = "the canyon has drawn": rise.js never waits for a picture of it */
export const createWaterlineView = () => ({ frames: Infinity, basePitch: 0, render: (_look, draw) => draw(), warm: soon });
/* dg-scene.js */
export function createGorge() {
  const descent = { top: -2.8, bottom: -56, sea: -62, stations: [{ name: "insight", y: -14 }, { name: "discipline", y: -26 }, { name: "strategies", y: -38 }, { name: "values", y: -47 }, { name: "open", y: -55 }] };
  return { standIn: true, THREE, descent, ready: true, parked: false, info: {}, ocean: null, res: null, renderer: null, load: soon, warm: soon, render: none, fitWaterEdges: none, park: none, wake: none, prime: none, setSize: none, setRes: none, dispose: none };
}
/* dg-dive.js, the straight descent: slower near each station, camY(g) = depth at g */
export async function createDive({ gorge, T }) {
  const depthTravel = T.depthTravel || 1100, entry = T.entry, D = gorge.descent, sy = (n) => D.stations.find((s) => s.name === n).y;
  T.entry += 330, T.travel += 330, T.canyonLift = 0;
  const top = D.top, end = sy("open"), holds = ["insight", "discipline", "strategies"].map(sy), N = 512, way = new Float32Array(N + 1);
  for (let i = 1, sum = 0; i <= N; i++) {
    const y = top + (end - top) * i / N;
    let w = 1 + 1.2 * Math.exp(-(((y - top) / 3) ** 2));
    for (const h of holds) w += 2.2 * Math.exp(-(((y - h) / 2.6) ** 2));
    way[i] = sum += w;
  }
  for (let i = 1; i <= N; i++) way[i] /= way[N];
  return {
    standIn: true, descent: true, stationY: holds, lane: false,
    u: (g) => g < T.entry ? entry / depthTravel * (1 - (1 - clamp01((g / T.entry - .5) / .5)) ** 3) : Math.min(1, (g - 330) / depthTravel),
    camY(g, before) {
      if (g <= T.entry) return before;
      const s = clamp01((g - T.entry) / (T.travel - T.entry));
      let lo = 0, hi = N;
      for (; hi - lo > 1;) {
        const m = lo + hi >> 1;
        way[m] < s ? lo = m : hi = m;
      }
      return top + (end - top) * (lo + (s - way[lo]) / Math.max(1e-9, way[hi] - way[lo])) / N;
    },
    dispose: none
  };
}
