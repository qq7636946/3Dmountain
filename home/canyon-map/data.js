/* 峽谷新樣式測試頁：章節、地名、外觀數值。文案全部取自首頁 index.html，沒有新增公司資訊。 */

/* at = 這一章停在捲動路程的哪裡（0–1）；from–to = 標題出現的範圍 */
export const CHAPTERS = [
  { id: "insight", no: "02", at: .15, from: .085, to: .225, en: ["INSIGHT", "WITH DISCIPLINE"], zh: "以科技洞察市場，以紀律創造長期價值" },
  { id: "course", no: "02", at: .29, from: .245, to: .355, en: ["INSIGHT", "SETS THE COURSE"], zh: "讓洞察形成方向，讓資本隨之向前" },
  { id: "value", no: "02", at: .41, from: .375, to: .465, en: ["CAPITAL", "FLOWS FORWARD"], zh: "讓資源流向真正有價值的地方" },
  { id: "perspective", no: "02", at: .55, from: .505, to: .6, en: ["WHERE", "VALUE CONNECTS"], zh: "知識、科技、企業、人才與資本，在恒灝相互連結" },
  { id: "ai", no: "02", at: .66, from: .63, to: .695, card: true, en: ["AI", "QUANT TRADING"], zh: "以 AI 與量化思維，探索市場中的投資機會" },
  { id: "public", no: "02", at: .74, from: .71, to: .775, card: true, en: ["PUBLIC", "EQUITIES"], zh: "關注上市櫃企業，洞察產業發展中的投資價值" },
  { id: "private", no: "02", at: .82, from: .79, to: .855, card: true, en: ["PRE-IPO", "INVESTMENT"], zh: "與具潛力的企業對話，探索上市前的成長契機" },
  { id: "derivatives", no: "02", at: .9, from: .87, to: .93, card: true, en: ["DERIVATIVE", "STRATEGIES"], zh: "透過衍生性商品，拓展金融策略的可能" }
];

/* 地圖上的地方。x、z 是地形座標（y 由地形算）。kind：range 山脈（名字躺在地上）／path 策略（圓點、名字、可以點）／hub 湖
   wave：俯視時從中心往外依序出現的次序 */
export const PLACES = [
  { id: "hub", kind: "hub", x: 2, z: -20, wave: 0, en: "FINNOVATION", zh: "恒灝創新" },
  { id: "ai", kind: "path", x: -66, z: 2, wave: 2, en: "AI QUANT TRADING", zh: "AI 量化交易" },
  { id: "public", kind: "path", x: 62, z: -38, wave: 2, en: "PUBLIC EQUITIES", zh: "上市櫃投資" },
  { id: "private", kind: "path", x: 68, z: 42, wave: 3, en: "PRE-IPO INVESTMENT", zh: "未上市・PRE-IPO" },
  { id: "derivatives", kind: "path", x: 7, z: 37, wave: 3, en: "DERIVATIVE STRATEGIES", zh: "衍生性商品" },
  { id: "knowledge", kind: "range", x: -38, z: 42, wave: 1, en: "KNOWLEDGE", zh: "知識" },
  { id: "technology", kind: "range", x: -54, z: -34, wave: 1, en: "TECHNOLOGY", zh: "科技" },
  { id: "enterprise", kind: "range", x: 48, z: -60, wave: 2, en: "ENTERPRISE", zh: "企業" },
  { id: "talent", kind: "range", x: 72, z: 6, wave: 2, en: "TALENT", zh: "人才" },
  { id: "capital", kind: "range", x: 30, z: 46, wave: 2, en: "CAPITAL", zh: "資本" }
];

/* 調整面板：key、中文名、最小、最大、每格 */
export const DIALS = [
  { group: "光", items: [["sun", "陽光強度", 0, 2, .01], ["pool", "光池對比（四周變暗）", 0, 1, .01], ["poolSize", "光池大小", 8, 90, 1], ["warm", "陽光暖度", 0, 1, .01], ["sunAz", "太陽方向", -180, 180, 1], ["sunEl", "太陽高度", 6, 70, 1]] },
  { group: "地", items: [["relief", "山的起伏", .4, 1.8, .01], ["rock", "岩石亮度", .5, 1.8, .01], ["green", "草地深淺", .4, 1.6, .01], ["sat", "顏色濃淡", 0, 1.6, .01], ["blue", "偏藍（貼近首頁）", 0, 1, .01], ["detail", "表面細節", 0, 1.6, .01]] },
  { group: "水與空氣", items: [["river", "河流光線", 0, 2, .01], ["mist", "薄霧", 0, 1.5, .01], ["cloud", "山頂小雲", 0, 1, .01], ["dust", "空氣中的微粒", 0, 1, .01]] },
  { group: "鏡頭", items: [["tilt", "四周模糊（移軸）", 0, 1.5, .01], ["fov", "視角", 24, 60, 1], ["sway", "滑鼠帶動鏡頭", 0, 1, .01], ["glide", "滾動滑順（小＝更滑）", 1, 7, .1]] }
];

/* 三種外觀 */
export const LOOKS = {
  blend: { name: "融合色", sun: 1.12, pool: .62, poolSize: 34, warm: .42, sunAz: -62, sunEl: 27, relief: 1, rock: 1.06, green: .92, sat: .92, blue: .5, detail: 1, river: 1, mist: .55, cloud: .5, dust: .35, tilt: 1, fov: 36, sway: 0, glide: 2.6 },
  gold: { name: "金光色", sun: 1.22, pool: .74, poolSize: 30, warm: .9, sunAz: -62, sunEl: 24, relief: 1.08, rock: 1.1, green: .84, sat: 1.02, blue: .08, detail: 1, river: .7, mist: .4, cloud: .6, dust: .5, tilt: 1.15, fov: 36, sway: 0, glide: 2.6 },
  brand: { name: "品牌藍", sun: 1.02, pool: .56, poolSize: 38, warm: .16, sunAz: -62, sunEl: 30, relief: 1, rock: 1.04, green: .82, sat: .7, blue: .95, detail: 1, river: 1.35, mist: .75, cloud: .4, dust: .3, tilt: .9, fov: 36, sway: 0, glide: 2.6 }
};
