export const DIALS = [["uTone", "色調", 0, 1], ["uSun", "陽光強度", .4, 1.6], ["uAmb", "陰影亮度", .4, 1.8], ["uBlue", "偏藍", 0, 1], ["uAir", "遠處空氣", 0, 1.2], ["uShade", "雲影", 0, 1], ["uTall", "山谷高度", 0, .6]];
export const LOOKS = [   /* 色調的三個位置：原本的 index-v4、現在的預設、index-v3 那麼深 */
  { id: "v4", name: "原本", v: { uTone: 0 } },
  { id: "base", name: "現在", v: null },                                                            /* 用 light.js 自己的值 */
  { id: "v3", name: "像 v3", v: { uTone: 1 } }];
