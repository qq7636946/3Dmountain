/* 山谷地圖・文字與畫面數值（2026-12-24）
   文字全部取自首頁 index.html 現有的句子，只是重新排進卡片，沒有新增公司資訊。
   view＝飛到那個地方時的鏡頭（方位、俯角、距離、視角）；看的點固定是那個地方，所以它一定停在畫面正中央。 */

/* 全景：和首頁「俯視山谷」停下來的畫面一樣 */
export const HOME_VIEW = { azimuth: 320.3, tilt: 64.367, distance: 17.121, fov: 23.1, tx: 1.07, ty: .079, tz: -1.02, roll: 2, shiftX: -.005, shiftY: -.089 };

/* 開場：貼近河面往地平線看，再升上來 */
export const OPEN_VIEW = { azimuth: 285, tilt: 82, distance: 9, fov: 30, tx: .1, ty: .4, tz: 0, roll: 0, shiftX: 0, shiftY: 0 };

export const SITES = [
  { id: 'ai', i: 0, en: ['AI', 'QUANT TRADING'], enLine: 'AI QUANT TRADING', zh: 'AI 量化交易', line: '以 AI 與量化思維，探索市場中的投資機會',
    rows: [['方法', 'AI 與量化思維'], ['關注', '市場中的投資機會'], ['做法', '資料分析・模型驗證']],
    more: { zh: '以科技，拓展洞察', text: '連結資料分析與金融專業，將複雜訊號轉化為可驗證的投資思考' },
    picture: 'valley-map/pictures/ai.webp', view: { azimuth: 296, tilt: 70, distance: 7.4, fov: 23.1 } },
  { id: 'public', i: 1, en: ['PUBLIC', 'EQUITIES'], enLine: 'PUBLIC EQUITIES', zh: '上市櫃投資', line: '關注上市櫃企業，洞察產業發展中的投資價值',
    rows: [['對象', '上市櫃企業'], ['關注', '產業發展中的投資價值'], ['做法', '產業脈絡・價值判斷']],
    more: { zh: '深度研究，理解價值', text: '從資料、產業與市場脈絡出發，讓每一個判斷都有清晰的依據' },
    picture: 'valley-map/pictures/public.webp', view: { azimuth: 331, tilt: 72.5, distance: 7.8, fov: 23.1 } },
  { id: 'private', i: 2, en: ['PRE-IPO', 'INVESTMENT'], enLine: 'PRE-IPO INVESTMENT', zh: '未上市與 PRE-IPO', line: '與具潛力的企業對話，探索上市前的成長契機',
    rows: [['對象', '具潛力的企業'], ['關注', '上市前的成長契機'], ['做法', '資本支持・長期成長']],
    more: { zh: '以長期，陪伴成長', text: '讓知識、資本與企業彼此連結，從共同理解走向長期價值' },
    picture: 'valley-map/pictures/private.webp', view: { azimuth: 277, tilt: 73, distance: 6.6, fov: 23.1 } },
  { id: 'derivatives', i: 3, en: ['DERIVATIVE', 'STRATEGIES'], enLine: 'DERIVATIVE STRATEGIES', zh: '衍生性商品', line: '透過衍生性商品，拓展金融策略的可能',
    rows: [['工具', '衍生性商品'], ['關注', '金融策略的可能'], ['做法', '風險檢視・決策紀律']],
    more: { zh: '以紀律，面對變化', text: '持續檢視風險、假設與條件，在變動的市場中維持決策的一致性' },
    picture: 'valley-map/pictures/derivatives.webp', view: { azimuth: 264, tilt: 70.5, distance: 7.2, fov: 23.1 } }
];

/* 全景的標題、巡覽的標題（首頁原句）*/
export const TITLES = {
  home: { en: ['WHERE', 'VALUE CONNECTS'], zh: '知識、科技、企業、人才與資本，在恒灝相互連結' },
  tour: { en: ['FOUR PATHS', 'ONE VISION'], zh: '四大投資領域，連結科技與金融的產業價值' }
};

/* 躺在地上的五個名字（標題那一句裡的五個詞）。u、v 之後由 marks.js 依畫面決定 */
export const NAMES = [
  { id: 'knowledge', en: 'KNOWLEDGE', zh: '知識' }, { id: 'technology', en: 'TECHNOLOGY', zh: '科技' }, { id: 'enterprise', en: 'ENTERPRISE', zh: '企業' },
  { id: 'talent', en: 'TALENT', zh: '人才' }, { id: 'capital', en: 'CAPITAL', zh: '資本' }
];
