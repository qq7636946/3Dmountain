/* 配樂＋水聲（2026-12-31）。按了按鈕才載入、才開：沒按的人一個位元組都不會多拿。首頁、關於、投資項目、最新消息、消息文章共用這一支。
   配樂 ocean.m4a《遠洋》是為這個網站寫的原創曲，樂器聲音全部是算出來的，沒有取樣、沒有外部素材。
   曲子裡自己有一口氣的收尾，循環就從那裡接回去；水聲一直在底下，聽不到空白。
   跟著地方走：水下悶悶的，破水那一下打開；山谷、大海最清楚；看新聞時退後一點 */
const FILE = new URL("./ocean.m4a?v=1", import.meta.url).href;   /* 《遠洋》 */
const PLACE = {   /* 配樂：低通、音量｜水聲：低通、高通、音量、起伏 */
  under: [1500, .92, 460, 50, .130, .012], canyon: [19000, 1, 1250, 90, .085, .010], climb: [19000, 1, 860, 110, .060, .010], rivers: [19000, 1, 620, 120, .045, .010],
  reef: [6500, .88, 460, 50, .100, .012],   /* 投資項目：整頁都在水下，留一點水感就好 */
  coast: [19000, 1, 820, 60, .075, .034], news: [7000, .74, 560, 70, .045, .017], earth: [19000, .92, 320, 60, .025, .008]
};
let ctx = null, el = null, veil = null, song = null, low = null, high = null, gain = null, swell = null, on = false, was = "", rest = 0;
function build() {
  const A = window.AudioContext || window.webkitAudioContext; if (!A) throw new Error("no audio"); ctx = new A();
  /* 配樂：邊載邊播，解碼在瀏覽器自己的執行緒，不佔畫面 */
  el = new Audio(); el.preload = "auto"; el.loop = true; el.src = FILE; veil = ctx.createBiquadFilter(); veil.type = "lowpass"; veil.Q.value = .4; veil.frequency.value = 1500; song = ctx.createGain(); song.gain.value = 0;
  ctx.createMediaElementSource(el).connect(veil); veil.connect(song); song.connect(ctx.destination);
  /* 水聲：和 index-v4/life/sound.js 同一種做法，小聲一點讓給配樂 */
  const R = 22050, n = R * 5, b = ctx.createBuffer(2, n, R), fade = R >> 1;
  for (let c = 0; c < 2; c++) {
    const v = b.getChannelData(c), x = new Float32Array(n + fade); let s = 0;
    for (let i = 0; i < x.length; i++) { s = s * .914 + (Math.random() * 2 - 1) * .086; x[i] = s * 2; }
    for (let i = 0; i < n; i++) { const k = i < fade ? i / fade : 1; v[i] = x[i] * Math.sqrt(k) + (k < 1 ? x[n + i] * Math.sqrt(1 - k) : 0); }
  }
  const src = ctx.createBufferSource(); src.buffer = b; src.loop = true; low = ctx.createBiquadFilter(); low.type = "lowpass"; low.frequency.value = 240; high = ctx.createBiquadFilter(); high.type = "highpass"; high.frequency.value = 60; gain = ctx.createGain(); gain.gain.value = 0;
  const slow = ctx.createOscillator(); slow.frequency.value = .11; swell = ctx.createGain(); swell.gain.value = 0;
  slow.connect(swell); swell.connect(gain.gain); src.connect(low); low.connect(high); high.connect(gain); gain.connect(ctx.destination); src.start(); slow.start();
}
function apply(k, t) {
  const [f, m, l, h, g, s] = PLACE[k] || PLACE.canyon, now = ctx.currentTime, to = (p, v, q) => p.setTargetAtTime(v, now, q);
  to(veil.frequency, f, Math.max(.3, t)); to(song.gain, on ? m : 0, on ? .35 : .22);
  to(low.frequency, l, t); to(high.frequency, h, t); to(gain.gain, on ? g : 0, on ? Math.max(.12, t) : .25); to(swell.gain, on ? s : 0, .5);
}
/* 有的手機要在手指碰到的那一刻才准播：被擋下來就等下一次碰 */
const play = () => { clearTimeout(rest); el.play().catch(e => { if (on && e.name === "NotAllowedError") addEventListener("pointerup", () => { if (on) { ctx.resume(); play(); } }, { once: true }); }); };
const pause = ms => { clearTimeout(rest); rest = setTimeout(() => { if (!on || document.hidden) el.pause(); }, ms); };
/* sound(true)／sound(false)：開、關。再打開會從剛才停的地方接下去 */
export async function sound(v) {
  on = !!v;
  try { if (!ctx) { if (!on) return; build(); } if (on) play(); else pause(1400); await ctx.resume(); apply(was || "under", .25); } catch (e) { console.warn("這個瀏覽器不能播放聲音：", e.message); }
}
/* where(f.stage)：每格都可以叫，只有換地方才真的動 */
export function where(k) { if (k === was) return; const quick = was === "under" && k === "canyon"; was = k; if (ctx) apply(k, quick ? .09 : .6); }
export const isOn = () => on;
document.addEventListener("visibilitychange", () => { if (!ctx) return; if (document.hidden) { ctx.suspend(); el.pause(); } else if (on) { ctx.resume().catch(() => { }); play(); } });
