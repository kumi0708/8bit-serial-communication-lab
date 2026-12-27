// 題字。左の2文字は朝の色、右の2文字は夜の色。上に小鳥がとまる
import { canvas, dots, paint, pick, rgb, bayer, INK } from './pix.mjs'; import { bird, put } from './birds.mjs';
export function logo() {
  const K = 3, chars = [...'トリカエ'], w = 4 * 16 * K + 26, h = 76, set = new Map(), [c, g] = canvas(w, h);
  chars.forEach((ch, i) => { const y0 = i % 2 ? 4 : 0; for (const [x, y] of dots(ch)) for (let a = -1; a < K + 1; a++) for (let b = -1; b < K + 1; b++) set.set((8 + i * (16 * K + 3) + x * K + a) + ',' + (18 + y0 + y * K + b - 6), i); });
  const at = (x, y) => set.get(x + ',' + y), R = [['#c8283c', '#f4503c', '#ff8a48', '#ffc85c', '#fff4b8'], ['#1c4cb0', '#2488d8', '#38c8d8', '#8cf0cc', '#f0fff0']];
  g.drawImage(paint(w, h, (x, y) => { const i = at(x, y); if (i !== undefined) { const r = R[i >> 1]; if (at(x, y - 1) === undefined || at(x - 1, y) === undefined) return rgb('#ffffff'); return pick(r, 1 - (y - 16) / 52, x, y, 1); } for (let a = -3; a <= 3; a++) for (let b = -6; b <= 3; b++) if (a * a + Math.min(0, b + 3) ** 2 + Math.max(0, b) ** 2 <= 9 && at(x + a, y + b) !== undefined) return rgb(INK); }), 0, 0);
  put(g, bird(24, .22, { up: true }), 38, 15); put(g, bird(32, .22, { dir: -1 }), 180, 17); return c;
}
