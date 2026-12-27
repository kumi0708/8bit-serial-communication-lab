// 音。すべて波形から作る。1なら歌い、0なら黙るので、送っている数がそのまま旋律になる
let ac, out, on = localStorage.getItem('torikae-sound') !== '0', noise;
export const enabled = () => on;
export const setSound = v => { on = v; localStorage.setItem('torikae-sound', v ? '1' : '0'); if (out) out.gain.value = v ? .5 : 0; };
export function unlock() {
  if (!ac) { ac = new AudioContext(); out = ac.createGain(); out.gain.value = on ? .5 : 0; out.connect(ac.destination); noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  if (ac.state === 'suspended') ac.resume();
}
const N = n => 440 * 2 ** ((n - 69) / 12), now = () => ac.currentTime;
function tone(f, t, d, type = 'square', v = .06, to = f) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d); }
function hiss(t, d, v, f = 1200, type = 'lowpass') { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = type; b.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + d); s.connect(b).connect(g).connect(out); s.start(t, Math.random() * .4); s.stop(t + d); }
const chirp = (n, t, v = .09) => { tone(N(n) * .82, t, .05, 'triangle', v, N(n) * 1.06); tone(N(n), t + .04, .16, 'triangle', v); tone(N(n) * 2, t + .04, .07, 'square', v * .13); };
// 1小節が1バイト。和音の根と、ビットの場所ごとの音の高さ
const ROOT = [[53, 57, 55, 50, 53, 48], [57, 53, 60, 55, 57, 52], [50, 46, 53, 48, 50, 45]], SCALE = [[0, 4, 7, 9, 12, 9, 14, 16], [0, 7, 4, 12, 9, 7, 16, 12], [0, 3, 7, 10, 12, 10, 15, 19]];
let beat = 0;
/** クロックが下がったとき。半拍あとの「読む瞬間」に合わせて、伴奏を予約する */
export function fall(e, song) {
  if (!ac || !on) return; const half = e.frames / 120, t = now(), rd = t + half; if (e.n < 0) return tone(N(e.n === -1 ? 84 : 77), rd, .08, 'square', .04);
  beat = e.n; const r = ROOT[song][(beat >> 3) % 6], b = beat & 7; tone(N(r - 12), rd, .26, 'triangle', b % 2 ? .1 : .2); if (b % 4 === 0) tone(118, rd, .13, 'sine', .4, 42); if (b % 4 === 2) hiss(rd, .1, .16, 2400); hiss(rd, .03, .05, 7000, 'highpass'); hiss(t, .025, .03, 7000, 'highpass'); tone(N(r + 12 + [0, 7, 12, 7][b & 3]), t, .09, 'square', .012); tone(N(r + 12 + [4, 12, 7, 16][b & 3]), rd, .09, 'square', .012);
}
const seq = (a, d, v, type = 'square', len = 3) => a.forEach((n, i) => tone(N(n), now() + i * d, d * len, type, v));
export const sfx = {
  read(e, song) { const r = ROOT[song][(e.n >> 3) % 6] + 24, s = SCALE[song][e.bit]; if (!e.ok) { tone(110, now(), .2, 'sawtooth', .07, 70); hiss(now(), .12, .12, 900); return; } if (e.got) chirp(r + s, now()); if (e.back) tone(N(r + s - 5), now() + .02, .15, 'sine', .05); },
  byte(e) { e.ok ? seq([72, 76, 79, 84], .045, .035) : seq([60, 56, 53], .09, .06, 'sawtooth'); }, bolt() { hiss(now(), .5, .5, 700); hiss(now(), .08, .3, 5000); },
  wrong() { seq([67, 63, 60, 54], .13, .07); }, trade() { seq([64, 71], .08, .03); }, clock(v) { tone(180, now(), .05, 'square', .07, 90); if (v) chirp(84, now() + .02, .07); }, all() { seq([72, 76, 79, 84, 88], .05, .04); }, unplug() { tone(300, now(), .15, 'square', .06, 80); },
  clear() { seq([60, 64, 67, 72, 76, 79, 84, 88, 91], .1, .07); },
};
/** 声の8ビットを、そのまま8つの拍で歌う */
export function sing(v, base = 84, when = 0) { if (!ac || !on) return; for (let i = 0; i < 16; i++) if (v >> 7 - (i & 7) & 1) chirp(base + [0, 4, 7, 4, 9, 7, 12, 7][i & 7], now() + when + i * .15, .08); }
export const play = (n, e, x) => ac && on && sfx[n]?.(e, x);
