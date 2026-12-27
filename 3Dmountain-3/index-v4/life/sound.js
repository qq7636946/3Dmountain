/* 環境水聲（2026-12-26，照 12-25 那一版改）：按了才開，聲音是算出來的，不用載檔案。
   水下悶悶的、山道裡貼著水最近、升到空中變遠、海岸有慢慢的起伏、升高看新聞時更遠、到地球只剩一點點 */
let ctx = null, gain = null, low = null, high = null, swell = null, on = false, was = "";
const PLACE = {   /* 低通、高通、音量、起伏 */
  under: [460, 50, .26, .02], canyon: [1250, 90, .20, .02], climb: [860, 110, .13, .02], rivers: [620, 120, .085, .02],
  coast: [820, 60, .16, .07], news: [560, 70, .09, .035], earth: [320, 60, .045, .015]
};
function build() {
  const A = window.AudioContext || window.webkitAudioContext; if (!A) throw new Error("no audio"); ctx = new A();
  const R = 22050, n = R * 5, b = ctx.createBuffer(2, n, R), fade = R >> 1;   /* 水聲都在低頻，取樣率一半就夠，按下去才不會頓 */
  for (let c = 0; c < 2; c++) {
    const v = b.getChannelData(c), x = new Float32Array(n + fade); let s = 0;
    for (let i = 0; i < x.length; i++) { s = s * .914 + (Math.random() * 2 - 1) * .086; x[i] = s * 2; }
    for (let i = 0; i < n; i++) { const k = i < fade ? i / fade : 1; v[i] = x[i] * Math.sqrt(k) + (k < 1 ? x[n + i] * Math.sqrt(1 - k) : 0); }   /* 頭尾疊在一起，循環聽不出接縫 */
  }
  const src = ctx.createBufferSource(); src.buffer = b; src.loop = true;
  low = ctx.createBiquadFilter(); low.type = "lowpass"; low.frequency.value = 240; high = ctx.createBiquadFilter(); high.type = "highpass"; high.frequency.value = 60; gain = ctx.createGain(); gain.gain.value = 0;
  const slow = ctx.createOscillator(); slow.frequency.value = .11; swell = ctx.createGain(); swell.gain.value = 0;
  slow.connect(swell); swell.connect(gain.gain); src.connect(low); low.connect(high); high.connect(gain); gain.connect(ctx.destination); src.start(); slow.start();
}
function apply(k, t) {
  const [l, h, g, s] = PLACE[k] || PLACE.canyon, now = ctx.currentTime;
  low.frequency.setTargetAtTime(l, now, t); high.frequency.setTargetAtTime(h, now, t); gain.gain.setTargetAtTime(on ? g : 0, now, on ? Math.max(.12, t) : .25); swell.gain.setTargetAtTime(on ? s : 0, now, .5);
}
/* sound(true)／sound(false)：開、關。要從按鈕的點擊裡叫，瀏覽器才准放 */
export async function sound(v) {
  on = !!v;
  try { if (!ctx) { if (!on) return; build(); } await ctx.resume(); apply(was || "under", .25); } catch (e) { console.warn("這個瀏覽器不能播放水聲：", e.message); }
}
/* where(f.stage)：每格都可以叫，只有換地方才真的動。破水的那一下打開得快，其他慢慢換 */
export function where(k) { if (k === was) return; const quick = was === "under" && k === "canyon"; was = k; if (ctx) apply(k, quick ? .09 : .6); }
export const isOn = () => on;
document.addEventListener("visibilitychange", () => { if (ctx) document.hidden ? ctx.suspend() : on && ctx.resume().catch(() => { }); });
