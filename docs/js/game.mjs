// 進行と操作。使うのは「押す」と「離す」だけ
import { create, step, out } from './core.mjs'; import { TITLE, LEVELS } from './levels.mjs'; import { bot } from './bot.mjs'; import { View } from './view.mjs'; import * as audio from './audio.mjs'; import * as dex from './dexdata.mjs'; import { nameOf } from './genome.mjs'; import { ms } from './link.mjs'; import { bird, put } from './birds.mjs'; import { canvas } from './pix.mjs'; import { L, lang } from './i18n.mjs';
const $ = q => document.querySelector(q), KEY = 'torikae-best', best = () => { try { return JSON.parse(localStorage.getItem(KEY) ?? '{}'); } catch { return {}; } }, touch = () => matchMedia('(pointer:coarse)').matches; export const debug = { hold: false };
let view, s, mode = 'title', live = false, last = 0, acc = 0, down = false, resultAt = 0, found = 0, shown = null;
export const NAMES = () => [L('朝と夜', 'Day and night'), L('氷と南の島', 'Ice and palms'), L('嵐の中で', 'In the storm')];

export function begin(i) { s = create(i); mode = i === TITLE ? 'title' : 'play'; acc = 0; resultAt = 0; found = 0; down = false; view.title = mode === 'title'; view.set(s); $('#title').hidden = mode !== 'title'; $('#result').hidden = true; $('#home').hidden = mode === 'title'; if (live) document.body.dataset.mode = mode; if (mode === 'title') for (let k = 0; k < 150; k++) once(); else for (const e of s.ev) audio.play(e.type, e, i); paint(); }
function once(hold = mode === 'title' ? bot(s) : down) {
  step(s, hold); const quiet = mode === 'title';
  for (const e of s.ev) {
    view.event(e, s); if (quiet) continue; if (e.type === 'fall') audio.fall(e, s.i); else audio.play(e.type, e, s.i);
    if (e.type === 'home') { audio.sing(s.a[2], 84); audio.sing(s.b[2], 72, .07); found += dex.add(s.seen); } if (e.type === 'wrong') found += dex.add(s.seen); if (e.type === 'clear') resultAt = s.t + 250;
  }
  view.tick(s); if (resultAt && s.t === resultAt) result(); if (!quiet && !debug.hold) hint();
}
function loop(t) { requestAnimationFrame(loop); const dt = Math.min(100, t - last); last = t; if (!live || debug.hold) return; acc += dt; let k = 0; while (acc >= 1000 / 60 && k++ < 6) { once(); acc -= 1000 / 60; } if (k > 6) acc = 0; view.draw(s); }

function hint() {
  const p = s.pos, n = s.list.length * 8, K = touch() ? L('画面', 'the screen') : L('スペース', 'Space'); let t = '';
  if (s.phase === 'wrong') t = L('ちがった数字だけ、もう一度送る', 'Only the wrong numbers will be sent again');
  else if (s.phase !== 'run' || p > n) t = '';
  else if (s.i === 0 && s.trade === 0) t = p < 5 ? L(`朱の波が高いところで、${K}を押す。低いところでは離す`, `Hold ${K} while the coral wave is high. Release when it is low`) : p < 11 ? L('まん中の線を横切る瞬間だけが、読まれる', 'Only the instant at the center line is read') : p < 16 ? L('送った分だけ、相手からも届いている', 'For every bit you send, one arrives') : L('絵は送っていない。届いた数字から、鳥を描いている', 'No picture is sent. The birds are drawn from numbers');
  else if (s.i === 0 && s.trade === 1 && p < 8) t = L('8回で、2羽が入れ替わる', 'Eight clocks, and the two birds trade places');
  else if (s.i === 1 && s.trade === 0 && p < 12) t = L('長いケーブルでは、電圧が遅れて上がる。少し早めに押す', 'On a long cable the voltage lags. Press a little early');
  else if (s.i === 2 && s.trade === 0) t = p < 7 ? L('クロックは相手が出す。テンポがゆれても、波についていく', 'They drive the clock now. Follow the wave, whatever the tempo') : p < 15 ? L('雷が落ちても、読む瞬間でなければ平気', 'Lightning is harmless unless it hits as the line is read') : '';
  if (t === shown) return; shown = t; $('#hint').hidden = !t; $('#hint').textContent = t;
}
function result() {
  const i = s.i, b = best(); if (b[i] === undefined || s.bad < b[i]) { b[i] = s.bad; localStorage.setItem(KEY, JSON.stringify(b)); }
  const T = [
    [L('朝が来て、夜が来た', 'Morning came, and so did night'), L('ニワトリが鳴いて日がのぼり、フクロウが鳴いて月が出た。送ったのは絵ではなく、12バイトの数字だけ。', 'The rooster called up the sun; the owl called up the moon. No picture crossed the sea, only 12 bytes of numbers.')],
    [L('それぞれの、海へ', 'Each to its own sea'), L('長いケーブルは、電気をためる。電圧が線を越えるまでの遅れを、きみは指で先回りした。', 'A long cable stores charge. Your finger ran ahead of the voltage, so it crossed the line in time.')],
    [L('嵐が、やんだ', 'The storm is over'), L('クロックがいっしょに届くから、テンポがゆれても読みまちがえない。これが「同期式」の強さ。', 'The clock travels with the data, so an uneven tempo never causes a misread. That is what synchronous means.')]][i];
  const el = $('#result'); el.innerHTML = `<h2 id="rt">${T[0]}</h2><p>${T[1]}</p><dl><div><dt>${L('読みちがい', 'misreads')}</dt><dd>${s.bad}</dd></div><div><dt>${L('送り直し', 'resends')}</dt><dd>${s.resent}</dd></div><div><dt>${L('新しい鳥', 'new birds')}</dt><dd>+${found}</dd></div><div><dt>${L('実物なら', 'real cable')}</dt><dd>${ms(s.clocks).toFixed(1)}<small>${L('ミリ秒', 'ms')}</small></dd></div></dl><div class="row"><button class="go" data-n="${i + 1}">${i < 2 ? NAMES()[i + 1] : L('図鑑を見る', 'See the birds')}</button><button data-n="${i}">${L('もう一度', 'Again')}</button></div>`;
  el.hidden = false; $('#hint').hidden = true; shown = null; el.querySelectorAll('[data-n]').forEach(q => { q.onclick = () => +q.dataset.n > 2 ? location.hash = '#/birds' : begin(+q.dataset.n); }); if (!debug.hold) el.querySelector('.go').focus({ preventScroll: true });
}
/** ⇄ のしるし */
export function swapMark(g, x, y, col) { g.fillStyle = col; g.fillRect(x - 9, y - 5, 15, 2); g.fillRect(x - 6, y + 3, 15, 2); for (let i = 0; i < 5; i++) { g.fillRect(x + 9 - i, y - 4 - i, 1, i * 2 + 1); g.fillRect(x - 9 + i, y + 4 - i, 1, i * 2 + 1); } }
export function paint() {
  if (!s) return; const b = best(); $('#tag').textContent = L('渡すと、同時に、もらう。', 'To give is to receive.'); $('#lead').textContent = L('朝の島にフクロウ、夜の島にニワトリ。ケーブルに0と1を送って、2羽を取り替える。', 'An owl stuck in the morning, a rooster stuck in the night. Send 0s and 1s down the cable and trade them back.');
  $('#go').textContent = L('交換する', 'Trade'); $('#home').textContent = L('タイトルへ', 'Title');
  $('#stages').innerHTML = NAMES().map((q, i) => `<button data-i="${i}"><canvas width="86" height="44"></canvas><span>${i + 1} ${q}</span>${b[i] !== undefined ? `<small>${b[i] ? L(`読みちがい ${b[i]}`, `${b[i]} misreads`) : L('ぜんぶ正解', 'perfect')}</small>` : ''}</button>`).join('');
  $('#stages').querySelectorAll('button').forEach((q, i) => { const t = LEVELS[i].trades[1], g = q.querySelector('canvas').getContext('2d'); put(g, bird(t.a[0], i ? .32 : .36), 19, 43); put(g, bird(t.b[0], .36, { dir: -1 }), 67, 43); swapMark(g, 43, 22, '#fff4dc'); q.onclick = () => { audio.unlock(); begin(i); }; });
  shown = null; if (mode === 'title') $('#hint').hidden = true; if (!$('#result').hidden) result();
}
export function show(v) { live = v; document.body.dataset.mode = v ? mode : 'page'; $('#game').hidden = !v; $('#home').hidden = !v || mode === 'title'; if (v) size(); }
const size = () => { const r = $('#game').getBoundingClientRect(); if (!r.width || !r.height) return; view.resize(r.width, r.height); if (s) { view.tick(s); view.draw(s); } };
export function init() {
  view = new View($('#screen')); size(); begin(TITLE); addEventListener('resize', size); $('#go').onclick = () => { audio.unlock(); begin(0); }; $('#home').onclick = () => begin(TITLE);
  const free = e => !live || mode === 'title' || !$('#result').hidden || e.metaKey || e.ctrlKey || e.altKey;
  addEventListener('keydown', e => { if (e.code === 'Escape' && live && mode !== 'title') return begin(TITLE); if (free(e)) return; if (e.code === 'KeyR') return begin(s.i); if (!['Space', 'ArrowUp', 'KeyX', 'KeyZ', 'Enter', 'KeyJ', 'KeyK'].includes(e.code)) return; e.preventDefault(); if (document.activeElement?.tagName === 'BUTTON') document.activeElement.blur(); audio.unlock(); down = true; });
  addEventListener('keyup', () => { down = false; }); addEventListener('blur', () => { down = false; }); const c = $('#screen'); c.onpointerdown = e => { if (mode === 'title') return; e.preventDefault(); audio.unlock(); c.setPointerCapture(e.pointerId); down = true; }; c.onpointerup = c.onpointercancel = () => { down = false; }; c.oncontextmenu = e => e.preventDefault();
  document.addEventListener('visibilitychange', () => { last = performance.now(); }); Object.assign(debug, { begin, bot, LEVELS, out, nameOf, tick: once, hint, draw: o => view.draw(s, o) }); Object.defineProperties(debug, { s: { get: () => s }, view: { get: () => view } }); requestAnimationFrame(loop);
}
