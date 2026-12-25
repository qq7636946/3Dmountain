/* 四條河到外海：章節、地名、外觀數值（2026-12-25）。文案全部取自首頁 index.html，沒有新增公司資訊。 */

/* at = 這一章停在捲動路程的哪裡（0–1）；from–to = 標題出現的範圍 */
export const CHAPTERS = [
  { id: "deep", no: "01", at: -1, from: -2, to: -.5, en: ["INSIGHT", "RUNS DEEP."], zh: "" },
  { id: "insight", no: "02", at: .06, from: .0, to: .12, en: ["INSIGHT", "WITH DISCIPLINE"], zh: "以科技洞察市場，以紀律創造長期價值" },
  { id: "course", no: "03", at: .2, from: .15, to: .25, en: ["INSIGHT", "SETS THE COURSE"], zh: "讓洞察形成方向，讓資本隨之向前" },
  { id: "value", no: "04", at: .32, from: .28, to: .372, en: ["CAPITAL", "FLOWS FORWARD"], zh: "讓資源流向真正有價值的地方" },
  { id: "perspective", no: "05", at: .55, from: .505, to: .6, en: ["WHERE", "VALUE CONNECTS"], zh: "知識、科技、企業、人才與資本，在恒灝相互連結" },
  { id: "ai", no: "06", at: .65, from: .62, to: .688, card: true, en: ["AI", "QUANT TRADING"], zh: "以 AI 與量化思維，探索市場中的投資機會" },
  { id: "public", no: "06", at: .745, from: .713, to: .778, card: true, en: ["PUBLIC", "EQUITIES"], zh: "關注上市櫃企業，洞察產業發展中的投資價值" },
  { id: "private", no: "06", at: .82, from: .793, to: .853, card: true, en: ["PRE-IPO", "INVESTMENT"], zh: "與具潛力的企業對話，探索上市前的成長契機" },
  { id: "derivatives", no: "06", at: .9, from: .87, to: .93, card: true, en: ["DERIVATIVE", "STRATEGIES"], zh: "透過衍生性商品，拓展金融策略的可能" }
];

/* 地圖上的地方：圓點、名字、可以點。hub 四條河出海的海灣，其餘四個策略各在自己那條河上。
   x、z 是地形座標（y 由地形算，lift 再抬高一點）；wave：從上面看時，由海灣往回依序出現的次序 */
export const PLACES = [
  { id: "hub", x: 1, z: -66, lift: .2, wave: 0, en: "FINNOVATION", zh: "恒灝創新" },
  { id: "ai", x: -45, z: -2, wave: 1, en: "AI QUANT TRADING", zh: "AI 量化交易" },
  { id: "derivatives", x: -17.8, z: -22, wave: 2, en: "DERIVATIVE STRATEGIES", zh: "衍生性商品" },
  { id: "private", x: 15.6, z: 9, wave: 3, en: "PRE-IPO INVESTMENT", zh: "未上市・PRE-IPO" },
  { id: "public", x: 55, z: -8.4, wave: 4, en: "PUBLIC EQUITIES", zh: "上市櫃投資" }
];

/* 躺在地上的字（預設不放，?names=1 才放；陽光巡五塊高地和標題的字跟著亮，還是用這份資料），line 從左到右。map：俯視時五塊高地的名字（sun＝陽光照過來的位置與大小）；show：經過這一段路時才出現的小字 */
const row = (x, z, deg, len, bend = 0) => { const a = deg * Math.PI / 180, c = Math.cos(a) * len / 2, n = Math.sin(a) * len / 2; return [[x - c, z - n], [x - Math.sin(a) * bend, z + Math.cos(a) * bend], [x + c, z + n]]; };
export const NAMES = [
  { id: "m-knowledge", map: 1, sun: [-32, -24, 24], word: "知識", en: "KNOWLEDGE", zh: "知識", size: 2.9, lift: .85, line: row(-32, -30, -32, 27) },
  { id: "m-technology", map: 1, sun: [-64, -50, 28], word: "科技", en: "TECHNOLOGY", zh: "科技", size: 2.9, lift: .85, line: row(-63, -57.5, 20, 30) },
  { id: "m-enterprise", map: 1, sun: [66, -46, 28], word: "企業", en: "ENTERPRISE", zh: "企業", size: 2.9, lift: .85, line: row(62, -54, -20, 29) },
  { id: "m-talent", map: 1, sun: [35, -20, 24], word: "人才", en: "TALENT", zh: "人才", size: 2.9, lift: .85, line: row(34, -25.5, 0, 19) },
  { id: "m-capital", map: 1, sun: [-2, -5, 24], word: "資本", en: "CAPITAL", zh: "資本", size: 2.9, lift: .85, line: row(-1, -3, 0, 21) }
];
/* 四條河出海的海灣：巡過五塊高地之後，陽光停在這裡 */
export const BAY = [0, -52, 50];

/* 調整面板：key、中文名、最小、最大、每格 */
export const DIALS = [
  { group: "光", items: [["sun", "陽光強度", 0, 2, .01], ["pool", "光池對比（四周變暗）", 0, 1, .01], ["poolSize", "光池大小", 8, 90, 1], ["warm", "陽光暖度", 0, 1, .01], ["sunAz", "太陽方向", -180, 180, 1], ["sunEl", "太陽高度", 6, 70, 1]] },
  { group: "地", items: [["relief", "山的起伏", .4, 1.8, .01], ["rock", "岩石亮度", .5, 1.8, .01], ["green", "草地深淺", .4, 1.6, .01], ["sat", "顏色濃淡", 0, 1.6, .01], ["blue", "偏藍（貼近首頁）", 0, 1, .01], ["detail", "表面細節", 0, 1.6, .01]] },
  { group: "水與空氣", items: [["river", "河流光線", 0, 2, .01], ["mist", "薄霧", 0, 1.5, .01]] },
  { group: "圖示波紋", items: [["ripple", "亮度", 0, 1.5, .01], ["rippleSize", "大小", 40, 180, 1], ["rippleSpeed", "快慢", .3, 2.5, .05]] },
  { group: "鏡頭", items: [["tilt", "四周模糊（移軸）", 0, 1.5, .01], ["fov", "視角", 24, 60, 1], ["glide", "滾動滑順（小＝更滑）", 1, 7, .1]] }
];

/* 三種外觀 */
export const LOOKS = {
  blend: { name: "融合色", sun: 1.1, pool: .5, poolSize: 38, warm: .12, sunAz: -48, sunEl: 34, relief: 1, rock: 1, green: 1, sat: .92, blue: .5, detail: 1, river: 1, mist: .45, tilt: 1, fov: 36, glide: 2.6, ripple: 1, rippleSize: 104, rippleSpeed: 1 },
  gold: { name: "金光色", sun: 1.22, pool: .74, poolSize: 30, warm: .9, sunAz: -62, sunEl: 24, relief: 1.08, rock: 1.1, green: .84, sat: 1.02, blue: .08, detail: 1, river: .7, mist: .4, tilt: 1.15, fov: 36, glide: 2.6, ripple: 1, rippleSize: 104, rippleSpeed: 1 },
  brand: { name: "品牌藍", sun: 1.02, pool: .56, poolSize: 38, warm: .16, sunAz: -62, sunEl: 30, relief: 1, rock: 1.04, green: .82, sat: .7, blue: .95, detail: 1, river: 1.35, mist: .75, tilt: .9, fov: 36, glide: 2.6, ripple: 1, rippleSize: 104, rippleSpeed: 1 }
};
