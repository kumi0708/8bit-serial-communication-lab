// 画面の切り替え
import * as game from './game.mjs'; import * as dex from './dex.mjs'; import * as lab from './lab.mjs'; import * as audio from './audio.mjs'; import * as store from './dexdata.mjs'; import { forget } from './pix.mjs'; import { logo } from './logo.mjs'; import { L, lang, toggle } from './i18n.mjs';
const $ = q => document.querySelector(q), PAGES = { birds: dex, lab }; let page = '';
function words() { document.documentElement.lang = lang; document.title = L('トリカエ — 渡すと、同時に、もらう', 'TORIKAE — To give is to receive'); $('.brand').textContent = L('トリカエ', 'TORIKAE'); $('#nplay').textContent = L('遊ぶ', 'Play'); $('#nbirds').textContent = L('図鑑', 'Birds'); $('#nlab').textContent = L('ラボ', 'Lab'); $('#lang').textContent = L('English', '日本語'); $('#sound').textContent = L('音 ', 'Sound ') + (audio.enabled() ? L('オン', 'on') : L('オフ', 'off')); game.paint(); }
function route() { page = location.hash.replace(/^#\/?/, ''); if (!PAGES[page]) page = ''; for (const [q, k] of [['#nplay', ''], ['#nbirds', 'birds'], ['#nlab', 'lab']]) page === k ? $(q).setAttribute('aria-current', 'page') : $(q).removeAttribute('aria-current'); dex.hide(); lab.hide(); $('#page').hidden = !page; $('#page').innerHTML = ''; $('#page').className = page; game.show(!page); if (page) PAGES[page].show($('#page')); scrollTo(0, 0); }
// 画面の中の文字もドット絵で描くので、字形が届いてから始める。届かないときは手持ちの字形で進む
await Promise.race([document.fonts.load('16px DotGothic16', 'トリカエ0123456789').catch(() => {}), new Promise(r => setTimeout(r, 2500))]); document.fonts.addEventListener?.('loadingdone', forget);
$('#logo').append(logo()); game.init(); words(); route(); addEventListener('hashchange', route);
$('#lang').onclick = () => { toggle(); words(); if (page) PAGES[page].show($('#page')); }; $('#sound').onclick = () => { audio.unlock(); audio.setSound(!audio.enabled()); words(); }; $('#nplay').onclick = $('.brand').onclick = () => { if (!page) game.begin(3); };
if (new URLSearchParams(location.search).has('debug')) window.tori = Object.assign(game.debug, { lab: lab.debug, dex: dex.debug, store });
document.documentElement.dataset.ready = '1';
