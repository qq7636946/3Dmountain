/* home-ui.src.css → home-ui.css : R becomes the long :root selector (24 ids) that wins over the older layers. */
const fs = require('node:fs'), path = require('node:path'), at = f => path.join(__dirname, f);
const R = ':root' + Array.from({ length: 24 }, (_, i) => `:not(#h${i + 1})`).join('') + '[data-home12]:not([data-h12ui-off])';
const src = fs.readFileSync(at('home-ui.src.css'), 'utf8');
const head = '/* made from home-ui.src.css by build-ui.cjs: edit the source, not this file */\n';
/* the element lists: every control and panel of the page, once */
const SETS = {
  btn: '#ru-chrome .ru-contact, #ru-chrome .ru-news, #ru-chrome .ru-index-btn, #fiWorld .fiw-outro-links button, #fiWorld .fiwo-pill, #news-earth .ne-btn',
  ico: '#ru-chrome .ru-burger, #ru-chrome .ru-sound, #fiWorld .fiw-top i, #fi-menu .fi-menu-close',
  late: '[data-phone-pics-on]:not([data-phone-late-off])', // phone, second half of the page (?phoneLate=0 = before): R@late body …
  panel: '#ru-chrome .ru-index, #ru-chrome .ru-pill, #sb-bar .sb-track, #sb-panel, #fiWorld .fiw-pin.is-home > span',
};
const out = src.replace(/@(btn|ico|panel|late)\b/g, (_, k) => SETS[k]).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[\s,{}])R(?=[\s\[{])/g, (m, a) => a + R).replace(/\n\s*\n+/g, '\n').trim();
fs.writeFileSync(at('home-ui.css'), head + out + '\n');
console.log('home-ui.css', (head.length + out.length) + ' bytes', (out.match(/#h24/g) || []).length + ' selectors');
