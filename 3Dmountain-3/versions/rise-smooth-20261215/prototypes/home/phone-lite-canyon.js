/* Phones with html[data-phone-lite]: the first act is pictures (phone-pics.js, phone-view-pic.js), so nobody sees the 3D canyon.
   This file stands in for four modules of it (the import map in index.html points there; the modules themselves also hand over to it):
   water-journey-scene-463.js, water-canyon-watershed-463.js, index1-5-terrain.js, terrain-workers.js.
   It keeps what the page's clocks read: a camera on the river's path, the path's length, the water at height 0. No terrain, no workers, no maps.
   ?phoneLite=0 = the real canyon. */
export const WATERSHED_STYLE_DEFAULTS = Object.freeze({ rockColor: "#899baa", skyColor: "#8fa5ba", mistColor: "#c2cdd6", exposure: 1, haze: 1, relief: 1 });
export const SHORELINE_DEFAULTS = Object.freeze({ foam: .75, shallow: .8, reflect: .55, wet: 1, micro: 1, strata: 1, crease: 1, frost: .55, pebbles: 0, foamColor: "#e9f0f4" });
export const RELIEF_DEFAULTS = Object.freeze({ ridge: 1, erosion: 1, ridgeFrost: 1, layers: 1, bankWater: 1, aerialGrain: 1, ridgeFine: 1, tone: 1, branching: 0, gullySpan: 440, erodibility: 1, facet: 0, asym: 0, rockBands: 1, snow: .6, snowLine: 600, lift: 1.4, peakRound: .8, crestSoft: .1, density: 1, slopeCap: 1.15, crestTame: .35, valleyReach: .9, farSoft: .08, horizon: .6, valley: 0, fan: 1, gap: 1 });
export const CANYON_VIEW_DEFAULTS = Object.freeze({ height: 2.4, lookAhead: 29, lookHeight: 2.9, pitch: 0, fov: 0, fovRamp: 5, lateral: 0, bank: 1, bob: 1, racing: .7, maxYaw: 45, rollBoost: 2.5, altWave: .6 });
export const WATERSHED_FLOW_DEFAULTS = Object.freeze({ count: 1, width: .065, brightness: 1, speed: 1, glow: .65, color: "#dcecf4", mist: .6, coreTint: 0, core: .6, halo: .7, pulse: .85, sparkle: .5, join: 1, meander: .6, depth: .75, headSize: 1, headBright: 1, headGlow: 1, headWidth: 1, tail: 1, spacing: 1, launch: 0, launchGlow: 1.5, surge: 0 });
export const WATERSHED_TERRAIN_DEFAULTS = Object.freeze({ height: 1, ridge: 1, relief: 1 });

/* the river's path and its half width, read from the real canyon at 41 equal steps (x, z, width) */
const PATH = [0,0,58.25,-8.69,-50.65,59.45,-13.03,-101.75,59.33,-1.64,-151.7,55.06,18.69,-198.89,47.59,41.56,-244.93,38.39,68.15,-288.82,29.06,97.92,-330.71,21.26,114.12,-378.79,16.62,103.11,-428.67,15.81,79.8,-474.44,16.05,52.38,-517.92,16.94,17.94,-555.95,18.28,-20.22,-590.4,19.77,-55.03,-628.1,21.1,-76.68,-674.52,21.97,-86.87,-724.78,22.19,-81.81,-775.65,21.72,-54.64,-818.82,20.65,-18.04,-854.9,19.23,18.37,-891.17,17.75,47.82,-933.21,16.55,73.97,-977.45,15.88,92.58,-1025.23,15.89,93.59,-1076.19,16.58,77,-1124.74,17.8,55.08,-1171.24,19.27,35.41,-1218.7,20.69,20.24,-1267.82,21.74,6.46,-1317.34,25.16,-4.55,-1367.55,32.97,-12.28,-1418.36,43.96,-17.59,-1469.49,57.04,-21.65,-1520.74,71.23,-25.39,-1572.01,85.59,-29.01,-1623.29,99.14,-31.99,-1674.61,110.79,-34.58,-1725.95,119.32,-37,-1777.31,123.35,-39.41,-1828.66,124.77,-42,-1880,126.25];
const clamp01 = (v) => Math.min(1, Math.max(0, v)), ROUTE_END = .865;

export async function createJourneySceneAsync(THREE) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(64, innerWidth / Math.max(1, innerHeight), .1, 6200), points = [];
  scene.fog = new THREE.FogExp2(0xb0c5e2, .001404);
  for (let i = 0; i < PATH.length; i += 3) points.push(new THREE.Vector3(PATH[i], 0, PATH[i + 1]));
  const curve = new THREE.CatmullRomCurve3(points), pathLength = curve.getLength(), look = new THREE.Vector3(),
    river = { mesh: new THREE.Object3D() }, effects = new THREE.Group(), watershed = { group: new THREE.Group(), effects: { group: effects } };
  river.mesh.name = "river (phone stand-in)", watershed.group.add(effects), scene.add(river.mesh, watershed.group), scene.updateMatrixWorld(true);
  const widthAt = (u) => {
    const x = clamp01(u) * (PATH.length / 3 - 1), i = Math.min(PATH.length / 3 - 2, Math.floor(x));
    return PATH[i * 3 + 2] + (PATH[i * 3 + 5] - PATH[i * 3 + 2]) * (x - i);
  };
  function update(progress = 0, time = 0, reduceMotion = false) {
    const t = clamp01(progress) * ROUTE_END;
    curve.getPointAt(t, camera.position), curve.getPointAt(Math.min(1, t + 29 / pathLength), look), look.y = 2.9;
    camera.position.y = 2.4 + (reduceMotion ? 0 : Math.sin(t * pathLength * .015) * .05 + Math.sin(t * pathLength * .007) * .035);
    camera.fov = 64 + 5 * THREE.MathUtils.smoothstep(t, .04, .55), camera.up.set(0, 1, 0), camera.lookAt(look), camera.updateProjectionMatrix(), camera.updateMatrixWorld();
  }
  update();
  return { standIn: true, scene, camera, curve, widthAt, river, alpineClouds: null, alpineAtmosphere: null, followLights: null, rivers: [], watershed, update,
    resize(w, h) { camera.aspect = w / Math.max(1, h), camera.updateProjectionMatrix(); }, setView() {}, stats: { pathLength, routeEnd: ROUTE_END, riverCount: 0, standIn: true }, dispose() {} };
}
export const startTerrainWorkers = () => globalThis.__TERRAIN_BAKE__ = { mode: "phone", state: "off", why: "the phone's first act is pictures", parts: [], used: null, ms: {}, check() {}, mark() {}, promise: Promise.resolve() };
export const preloadIndex15Terrain = () => Promise.resolve([]);
