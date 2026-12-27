import test from 'node:test'; import assert from 'node:assert/strict';
import { create, step, progress, out } from '../docs/js/core.mjs'; import { bot } from '../docs/js/bot.mjs'; import { LEVELS } from '../docs/js/levels.mjs';
const play = (i, f = bot, max = 60 * 240) => { const s = create(i), ev = []; while (s.phase !== 'clear' && s.t < max) { step(s, f(s)); ev.push(...s.ev); } return { s, ev }; };
LEVELS.slice(0, 3).forEach((l, i) => test(`${i + 1}面を、自動操縦が1ビットもまちがえずに終える`, () => {
  const { s } = play(i); assert.equal(s.phase, 'clear'); assert.equal(s.bad, 0); assert.equal(s.good, 48); assert.equal(progress(s), 1);
  assert.deepEqual(s.a, l.trades.at(-1).b); assert.deepEqual(s.b, l.trades.at(-1).a);
}));
test('人の指の遅れ（最大0.1秒のばらつき）があっても終えられる', () => {
  for (const i of [0, 1, 2]) for (const lag of [-3, 3, 6]) { const q = []; const { s } = play(i, s => { const p = Math.floor(s.pos + (s.l.tau * .69 - lag + 2) / s.l.frames(s.pos)); q.push(s.phase === 'run' && !!out(s, p)); return q.at(-1); }); assert.equal(s.phase, 'clear', `${i} ${lag}`); }
});
test('何も押さないと、0番の鳥が届き、送り直しになる', () => {
  const s = create(0); let w; while (!w && s.t < 6000) { step(s, false); w = s.ev.find(e => e.type === 'wrong'); }
  assert.equal(w.bird, 0); assert.deepEqual(s.a, LEVELS[0].trades[0].b); assert.deepEqual(w.list, [0, 1, 2]);   // それでも、相手の鳥は同時に届いている
  while (!s.resent && s.t < 9000) step(s, false); assert.equal(s.resent, 1);
});
test('まちがえたバイトだけを送り直す', () => { let broken = false; const { s, ev } = play(0, s => { if (!s.tries && s.trade === 0 && s.pos > 8 && s.pos < 9) { broken = true; return true; } return bot(s); }); assert.ok(broken); assert.deepEqual(ev.filter(e => e.type === 'wrong').map(e => e.list), [[1]]); assert.equal(s.phase, 'clear'); });
test('雷は、読む瞬間には落ちない', () => { const { ev } = play(2); assert.ok(ev.filter(e => e.type === 'bolt').length > 10); assert.ok(ev.filter(e => e.type === 'read').every(e => e.ok)); });
