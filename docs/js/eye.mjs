// 丸まった電圧と雑音。どの瞬間に読むのが安全かを調べる
import { random, bitAt } from './link.mjs';
/** ビットの列を、ケーブルを通ったあとの電圧（0〜5V）に変える。tau は1ビットの長さを1とした遅れ、n は1ビットの分割数 */
export function waveform(list, tau, noise, n = 32, seed = 1) {
  const r = random(seed), out = new Float32Array(list.length * n); let v = 0;
  list.forEach((b, i) => { for (let k = 0; k < n; k++) { v += (b * 5 - v) * (1 - Math.exp(-1 / n / Math.max(.004, tau))); out[i * n + k] = v + (r() + r() + r() - 1.5) * noise * .9; } }); return out;
}
/** 同じ1バイトを count 回送り、位置 at（0〜1）で読んだ結果を返す */
export function receive(byte, count, { tau, noise, at }, seed = 7) {
  const list = []; for (let i = 0; i < count * 8; i++) list.push(bitAt(byte, i & 7)); const n = 32, w = waveform(list, tau, noise, n, seed), res = [];
  for (let i = 0; i < count; i++) { let v = 0; for (let b = 0; b < 8; b++) v = v << 1 | (w[(i * 8 + b) * n + Math.min(n - 1, Math.floor(at * n))] > 2.5 ? 1 : 0); res.push(v); } return res;
}
