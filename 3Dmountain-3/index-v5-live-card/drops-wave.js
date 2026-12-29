/* 水滴落海的水波（2026-12-28）。
   水面的高度拆成 72 個圓形的波，每個波照真的水波公式自己振動：長波跑得快、短波跑得慢，所以一圈會自己散成好幾圈。
   推動它的只有一件事：球排開多少水。球進水、出水、快慢不同，波就不同；手停下來，波會自己走完、變平。
   單位：1＝球的半徑、秒。每格約 0.03 毫秒，沒有波的時候完全不算。 */
import * as THREE from "three";

export const WAVE = {
  g: 13, skin: .055,        /* 重力、表面張力：越大跑越快 */
  calm: .34, thin: .011,    /* 波多快變小：全部、短的波多一點 */
  push: .20, wide: .50, edge: .150,   /* 排開的水有多用力、範圍多寬；球邊那一圈細波多明顯 */
  steep: .50                /* 波最陡到多少 */
};
const N = 256, FAR = 9, K = 72, K0 = .22, K1 = 13;

function bessel(x) {        /* J0、J1（標準近似式） */
  if (x < 8) {
    const y = x * x;
    return [(57568490574 + y * (-13362590354 + y * (651619640.7 + y * (-11214424.18 + y * (77392.33017 - y * 184.9052456))))) / (57568490411 + y * (1029532985 + y * (9494680.718 + y * (59272.64853 + y * (267.8532712 + y))))),
      x * (72362614232 + y * (-7895059235 + y * (242396853.1 + y * (-2972611.439 + y * (15704.4826 - y * 30.16036606))))) / (144725228442 + y * (2300535178 + y * (18583304.74 + y * (99447.43394 + y * (376.9991397 + y)))))];
  }
  const z = 8 / x, y = z * z, a = x - .785398164, b = x - 2.356194491, k = Math.sqrt(.636619772 / x);
  return [k * (Math.cos(a) * (1 + y * (-.001098628627 + y * .00002734510407)) - z * Math.sin(a) * (-.01562499995 + y * .0001430488765)),
    k * (Math.cos(b) * (1 + y * (.00183105 - y * .00003516396496)) - z * Math.sin(b) * (.04687499995 - y * .0002002690873))];
}

export function createTank(rip) {
  const J0 = new Float32Array(N * K), J1 = new Float32Array(N * K), k = new Float32Array(K), w2 = new Float32Array(K), rub = new Float32Array(K), a = new Float32Array(K), b = new Float32Array(K), dk = (K1 - K0) / (K - 1), data = rip.tRip.value.image.data;
  for (let i = 0; i < K; i++) {
    k[i] = K0 + dk * i; w2[i] = k[i] * WAVE.g + WAVE.skin * k[i] ** 3; rub[i] = WAVE.calm + WAVE.thin * k[i] * k[i];
    const soft = k[i] * dk * (i ? 1 : .5) * (1 - .9 * (i / (K - 1)) ** 4);
    for (let j = 0; j < N; j++) { const [p, q] = bessel(k[i] * j * FAR / (N - 1)); J0[j * K + i] = p * soft; J1[j * K + i] = -q * k[i] * soft; }
  }
  const S = { alive: false, high: 0 };
  /* dV：這一格多排開幾成的球（負的是球離開水面）；r：接觸水面的圓多大 */
  S.push = (dV, r = 1) => {
    const w = WAVE.wide * (.55 + .45 * r), c = -WAVE.push * dV, e = WAVE.edge * dV;
    for (let i = 0; i < K; i++) { const x = k[i], far = Math.exp(-((x * w * 2.1) ** 2) / 4); a[i] += c * (Math.exp(-((x * w) ** 2) / 4) - .82 * far) + e * (bessel(x * (r + .10))[0] * Math.exp(-((x * .21) ** 2) / 4) - far); }   /* 中間壓下去、被擠開的水在旁邊隆起；接觸的那一圈再推出細的波 */
    S.alive = true;
  };
  S.reset = () => { a.fill(0); b.fill(0); data.fill(0); rip.tRip.value.needsUpdate = true; S.alive = false; S.high = 0; };
  S.step = dt => {
    if (!S.alive) return; const n = Math.max(1, Math.ceil(dt / .009)), h = dt / n;
    for (let m = 0; m < n; m++) for (let i = 0; i < K; i++) { b[i] = (b[i] - w2[i] * a[i] * h) * (1 - rub[i] * h); a[i] += b[i] * h; }
    let top = 0; for (let j = 0; j < N; j++) { let y = 0, s = 0; for (let i = 0, o = j * K; i < K; i++) { y += a[i] * J0[o + i]; s += a[i] * J1[o + i]; } data[j * 2] = s; data[j * 2 + 1] = y; if (s > top) top = s; else if (-s > top) top = -s; }
    if (top > WAVE.steep) { const q = WAVE.steep / top; for (let j = 0; j < N * 2; j++) data[j] *= q; }
    S.high = top; rip.tRip.value.needsUpdate = true; if (top < .0025) S.reset();
  };
  return S;
}
