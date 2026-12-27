// ゲームの規則。描画も音も知らない。step() を呼ぶと1コマ（60分の1秒）進み、できごとが ev に並ぶ
import { bitAt, clock, random } from './link.mjs';
import { LEVELS } from './levels.mjs';
export const HIGH = 5, READ = 2.5, LEAD = 4, RES = 24;   // 電圧、しきい値、数え始めの拍、1ビットあたりの記録の細かさ

export function create(i) {
  const l = LEVELS[i], s = { i, l, t: 0, ev: [], trade: -1, volt: 0, line: 0, hold: false, good: 0, bad: 0, resent: 0, clocks: 0, bytes: l.bytes ?? [0, 1, 2], total: 0, rnd: random(77 + i), seen: new Set(), phase: 'run', since: 0 };
  s.total = (l.loop ? 1 : l.trades.length) * s.bytes.length * 8; open(s, 0); return s;
}
/** 次の交換を始める */
function open(s, k) {
  const t = s.l.trades[k]; s.trade = k; s.a0 = [...t.a]; s.b0 = [...t.b]; s.a = [...t.a]; s.b = [...t.b];
  s.tries = 0; s.done = [0, 1, 2].map(j => !s.bytes.includes(j)); begin(s, s.bytes); see(s); s.ev.push({ type: 'trade', k });
}
/** 指定したバイトを送り始める。送り直しのときも、同じ手順を使う */
function begin(s, list) {
  s.list = list; for (const k of list) { s.a[k] = s.a0[k]; s.b[k] = s.b0[k]; }
  s.pos = -LEAD; s.phase = 'run'; s.since = 0; s.log = []; s.trace = new Float32Array((LEAD + list.length * 8 + 9) * RES).fill(-1); s.bolt = 0; s.flash = 0;
  s.bolts = s.l.bolts ? list.flatMap((_, j) => [2, 5, 7].map(n => j * 8 + n + (s.rnd() < .5 ? .12 : .74))) : [];
}
const see = s => { s.seen.add(s.a[0]); s.seen.add(s.b[0]); };
/** いま送っているのは、何番目のバイトの何ビット目か */
export const at = (s, n = Math.floor(s.pos)) => ({ j: n >> 3, k: s.list[n >> 3], bit: n & 7 });
/** n 番目に送るビット（out）と、同時に届くビット（back） */
export const out = (s, n) => n < 0 || n >= s.list.length * 8 ? 0 : bitAt(s.a0[s.list[n >> 3]], n & 7);
export const back = (s, n) => n < 0 || n >= s.list.length * 8 ? 0 : bitAt(s.b0[s.list[n >> 3]], n & 7);
/** 届け終わった割合。空の入れ替わりに使う */
export const progress = s => ((s.l.loop ? 0 : s.trade * 24) + s.bytes.filter(k => s.done[k]).length * 8 + (s.phase === 'run' ? s.log.filter((g, i) => g && i >> 3 === s.log.length - 1 >> 3 && s.log.length % 8).length : 0)) / s.total;
export const frames = s => s.l.frames(Math.max(0, s.pos)) * (1 + Math.min(3, s.tries) * .12);   // 失敗が続いたら、少しゆっくりにする

export function step(s, hold) {
  s.ev.length = 0; s.t++; s.since++; s.hold = !!hold; s.flash = Math.max(0, s.flash - 1);
  // 指が作る電圧。すぐには追いつかず、丸まって届く
  s.volt += ((hold ? HIGH : 0) - s.volt) * (1 - Math.exp(-1 / s.l.tau)); s.bolt *= .72;
  s.line = s.volt + (s.rnd() + s.rnd() - 1) * s.l.noise * 1.6 + s.bolt;
  if (s.phase === 'run') return run(s);
  if (s.phase === 'check' && s.since > 50) return check(s);
  if (s.phase === 'wrong' && s.since > 130) { s.tries++; s.resent++; begin(s, s.fix); s.ev.push({ type: 'again', list: s.fix }); }
  if (s.phase === 'home' && s.since > (s.l.loop ? 40 : 150)) open(s, (s.trade + 1) % s.l.trades.length);
}
function run(s) {
  const p0 = s.pos, p1 = s.pos = p0 + 1 / frames(s), n = Math.floor(p1), end = s.list.length * 8;
  s.trace[Math.floor((p1 + LEAD) * RES)] = s.line;
  for (const b of s.bolts) if (p0 < b && p1 >= b) { s.bolt = 4.2 * (s.volt > READ ? -1 : 1); s.flash = 9; s.ev.push({ type: 'bolt' }); }
  if (Math.floor(p0) !== n) s.ev.push({ type: 'fall', n, frames: frames(s), first: n >= 0 && n % 8 === 0 });
  if (Math.floor(p0 + .5) !== Math.floor(p1 + .5) && n >= 0 && n < end) sample(s, n);
  if (p1 >= end + .9) { s.phase = 'check'; s.since = 0; }
}
/** クロックが上がる瞬間。このときの電圧だけが、0か1として読まれる */
function sample(s, n) {
  const { k, bit } = at(s, n), want = out(s, n), got = s.line > READ ? 1 : 0, ok = got === want;
  [s.a[k], s.b[k]] = clock(s.a[k], s.b[k], got); s.clocks++; s.log[n] = ok; ok ? s.good++ : s.bad++; if (k === 0) see(s);
  s.ev.push({ type: 'read', n, k, bit, got, want, ok, back: back(s, n), volt: s.line });
  if (bit === 7) { s.done[k] = s.b[k] === s.a0[k]; s.ev.push({ type: 'byte', k, ok: s.done[k], a: s.a[k], b: s.b[k] }); }
}
/** 届いた数字を確かめる。違っていたバイトだけを送り直す */
function check(s) {
  s.since = 0; s.fix = [0, 1, 2].filter(k => !s.done[k]);
  if (s.fix.length) { s.phase = 'wrong'; s.ev.push({ type: 'wrong', list: s.fix, bird: s.b[0] }); return; }
  s.phase = 'home'; s.ev.push({ type: 'home', k: s.trade }); if (!s.l.loop && s.trade + 1 === s.l.trades.length) { s.phase = 'clear'; s.ev.push({ type: 'clear' }); }
}
