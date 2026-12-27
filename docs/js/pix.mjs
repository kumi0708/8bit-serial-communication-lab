// ドット絵の道具。画像ファイルは使わない
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return [c, g]; };
// 色の境目は、4×4の点の模様でぼかす
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const bayer = (x, y) => (B4[(y & 3) * 4 + (x & 3)] + .5) / 16;
export const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const hash = (x, y = 0) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
export const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), m = (p, q, t) => p + (q - p) * t; return m(m(hash(i, j), hash(i + 1, j), a), m(hash(i, j + 1), hash(i + 1, j + 1), a), b); };
export const fbm = (x, y) => noise(x, y) * .55 + noise(x * 2.1, y * 2.1) * .3 + noise(x * 4.3, y * 4.3) * .15;
const pals = new Map(), pal = r => { const k = r.join(); let p = pals.get(k); if (!p) pals.set(k, p = r.map(rgb)); return p; };
/** 0〜1の明るさを色の列へ。d は境目のぼかしの強さ */
export const pick = (ramp, t, x, y, d = .9) => { const p = pal(ramp); return p[Math.max(0, Math.min(p.length - 1, Math.floor(t * (p.length - 1) + (bayer(x, y) - .5) * d + .5)))]; };
export function paint(w, h, f) {
  const [c, g] = canvas(w, h), im = g.createImageData(c.width, c.height), d = im.data;
  for (let y = 0, i = 0; y < c.height; y++) for (let x = 0; x < c.width; x++, i += 4) { const p = f(x, y); if (p) { d[i] = p[0]; d[i + 1] = p[1]; d[i + 2] = p[2]; d[i + 3] = p[3] ?? 255; } }
  g.putImageData(im, 0, 0); return c;
}
export const rect = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
export const INK = '#1a1440', CREAM = '#fff4dc', CORAL = '#ff6a4d', MINT = '#4fe0c0', GOLD = '#ffd54a';

// 文字。DotGothic16 を8倍で描き、輪郭の集まる位置から格子のずれを求めて、マスの中心だけを読む
const glyphs = new Map(), words = new Map(); export const forget = () => { glyphs.clear(); words.clear(); };
function glyph(ch) {
  if (glyphs.has(ch)) return glyphs.get(ch);
  const K = 8, font = `${16 * K}px DotGothic16, monospace`, [m, q] = canvas(24 * K, 20 * K); q.font = font; const w = Math.round(q.measureText(ch).width / K); q.fillStyle = '#fff'; q.fillText(ch, 2 * K, 15 * K);
  const W = m.width, H = m.height, d = q.getImageData(0, 0, W, H).data, on = (x, y) => d[(y * W + x) * 4 + 3] > 127, ex = new Array(K).fill(0), ey = new Array(K).fill(0);
  for (let y = 1; y < H; y++) for (let x = 1; x < W; x++) { const v = on(x, y); if (v !== on(x - 1, y)) ex[x % K]++; if (v !== on(x, y - 1)) ey[y % K]++; }
  const far = e => { let b = 0, s = Infinity; for (let c = 0; c < K; c++) { let v = 0; e.forEach((n, i) => { const k = Math.abs(i - c), z = Math.min(k, K - k); v += n * (K / 2 - z) ** 2; }); if (v < s) { s = v; b = c; } } return b; }, cx = far(ex), cy = far(ey), list = [];
  for (let y = 0; y < 18; y++) for (let x = 0; x < w + 1; x++) if (on(Math.min(W - 1, (x + 2) * K + cx - (cx > 4 ? K : 0)), Math.min(H - 1, (y + 1) * K + cy))) list.push([x, y]);
  const r = { w, list }; glyphs.set(ch, r); return r;
}
/** ドット絵の文字。shadow を渡すと、まわりを縁取る */
export function text(str, col = '#ffffff', shadow = null, bold = false) {
  const key = str + col + shadow + bold; if (words.has(key)) return words.get(key); if (words.size > 600) words.clear();
  const set = new Set(); let w = 1; for (const ch of str) { const q = glyph(ch); for (const [x, y] of q.list) { set.add((x + w) * 32 + y); if (bold) set.add((x + w + 1) * 32 + y); } w += q.w; }
  const C = rgb(col), S = shadow && rgb(shadow), on = (x, y) => y >= 0 && y < 19 && set.has(x * 32 + y), c = paint(w + 2, 19, (x, y) => { if (on(x, y)) return C; if (S) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if (on(x + i, y + j)) return S; });
  words.set(key, c); return c;
}
/** 文字の形の点の集まり。題字に使う */
export const dots = ch => glyph(ch).list;

// 小さな字（5段）。数字と端子の名前だけ
const T5 = { 0: [7, 5, 5, 5, 7], 1: [2, 6, 2, 2, 7], 2: [7, 1, 7, 4, 7], 3: [7, 1, 7, 1, 7], 4: [5, 5, 7, 1, 1], 5: [7, 4, 7, 1, 7], 6: [7, 4, 7, 5, 7], 7: [7, 1, 1, 2, 2], 8: [7, 5, 7, 5, 7], 9: [7, 5, 7, 1, 7], S: [7, 4, 7, 1, 7], O: [7, 5, 5, 5, 7], I: [7, 2, 2, 2, 7], C: [7, 4, 4, 4, 7], V: [5, 5, 5, 5, 2], G: [7, 4, 5, 5, 7], N: [5, 7, 7, 7, 5], D: [6, 5, 5, 5, 6], '.': [0, 0, 0, 0, 2], '/': [1, 1, 2, 4, 4], '-': [0, 0, 7, 0, 0], '?': [7, 1, 3, 0, 2] };
export function tiny(g, str, x, y, col, k = 1) { g.fillStyle = col; [...String(str)].forEach((c, i) => (T5[c] ?? []).forEach((r, j) => { for (let b = 0; b < 3; b++) if (r >> 2 - b & 1) g.fillRect(Math.round(x) + (i * 4 + b) * k, Math.round(y) + j * k, k, k); })); }
export const tinyWidth = (s, k = 1) => (String(s).length * 4 - 1) * k;

const lights = new Map();
export function light(col, r) { r = Math.max(2, r | 0); const k = col + r; if (!lights.has(k)) { const p = rgb(col); lights.set(k, paint(r * 2, r * 2, (x, y) => { const v = 1 - Math.hypot(x - r + .5, y - r + .5) / r; return v > bayer(x, y) * .5 ? [...p, Math.min(1, v * v * 1.1) * 150] : null; })); } return lights.get(k); }
