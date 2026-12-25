/* 環境水聲（2026-12-25）：按了才開，和首頁同一種水聲（不用載檔案）。水下悶悶的、破水的時候打開、貼著河面最近、升到空中變遠、到外海有慢慢的起伏 */
let ctx = null, gain = null, low = null, high = null, swell = null, on = false, was = "";
const PLACE = { deep: [460, 50, .26, .02], river: [1250, 90, .20, .02], sky: [620, 120, .085, .02], sea: [820, 60, .16, .07] };   /* 低通、高通、音量、起伏 */
function build() {
  const A = window.AudioContext || window.webkitAudioContext; if (!A) throw new Error("no audio"); ctx = new A(); const n = ctx.sampleRate * 6, b = ctx.createBuffer(2, n, ctx.sampleRate), fade = ctx.sampleRate >> 1;
  for (let c = 0; c < 2; c++) { const v = b.getChannelData(c), x = new Float32Array(n + fade); let s = 0; for (let i = 0; i < x.length; i++) { s = s * .96 + (Math.random() * 2 - 1) * .04; x[i] = s * 3; } for (let i = 0; i < n; i++) { const k = i < fade ? i / fade : 1; v[i] = x[i] * Math.sqrt(k) + (k < 1 ? x[n + i] * Math.sqrt(1 - k) : 0); } }   /* 頭尾疊在一起，循環聽不出接縫 */
  const src = ctx.createBufferSource(); src.buffer = b; src.loop = true; low = ctx.createBiquadFilter(); low.type = "lowpass"; low.frequency.value = 240; high = ctx.createBiquadFilter(); high.type = "highpass"; high.frequency.value = 60; gain = ctx.createGain(); gain.gain.value = 0;
  const slow = ctx.createOscillator(); slow.frequency.value = .11; swell = ctx.createGain(); swell.gain.value = 0; slow.connect(swell); swell.connect(gain.gain); src.connect(low); low.connect(high); high.connect(gain); gain.connect(ctx.destination); src.start(); slow.start();
}
function apply(k, t) { const [l, h, g, s] = PLACE[k] || PLACE.river, now = ctx.currentTime; low.frequency.setTargetAtTime(l, now, t); high.frequency.setTargetAtTime(h, now, t); gain.gain.setTargetAtTime(on ? g : 0, now, on ? Math.max(.12, t) : .25); swell.gain.setTargetAtTime(on ? s : 0, now, .5); }
export async function sound(v) { on = !!v; try { if (!ctx) { if (!on) return; build(); } await ctx.resume(); apply(was || "deep", .25); } catch (e) { console.warn("這個瀏覽器不能播放水聲：", e.message); } }
/* 每格都可以叫，只有換地方才真的動 */
export function where(k) { if (k === was) return; was = k; if (ctx) apply(k, k === "river" ? .09 : .35); }
document.addEventListener("visibilitychange", () => { if (ctx) document.hidden ? ctx.suspend() : on && ctx.resume().catch(() => { }); });
