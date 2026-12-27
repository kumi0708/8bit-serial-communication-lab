// 8ビットの数から、1羽の鳥を描く。体（2ビット）、色（3ビット）、かんむり、くちばし、目
import { canvas, rgb, bayer, pick, noise, INK } from './pix.mjs'; import { genome, sizeOf, ID } from './genome.mjs';
export const COLORS = [
  ['#8078b4', '#b9b2dc', '#e6e0f6', '#ffffff', '#ffffff'], ['#b85414', '#ec9420', '#ffc72e', '#ffe45c', '#fff6b0'],
  ['#a02a68', '#e0508a', '#ff86a8', '#ffb4c0', '#ffe2dc'], ['#82163c', '#c42840', '#f24a34', '#ff7e44', '#ffc05c'],
  ['#1c2f8e', '#2a5cd4', '#4a94fc', '#86c8ff', '#d2f2ff'], ['#0c5450', '#16885a', '#44b854', '#92dc5c', '#e2f88c'],
  ['#42223c', '#74383a', '#a85c3c', '#d08c50', '#f2c888'], ['#100f38', '#1e2058', '#323a80', '#5664ac', '#98a8e0'],
];
const CREAM = ['#b08078', '#e0b090', '#fadcb0', '#fff2d4', '#fffdf2'], BEAK = ['#a8380c', '#e86a14', '#ffa024', '#ffd24c', '#fff0a0'], COMB = ['#7a1038', '#c01c3c', '#f03c3c', '#ff7458', '#ffb088'], LEG = ['#8a3010', '#d86018', '#ff9628', '#ffbe48', '#ffe07c'];

/** 点を置く台。部品を奥から順に重ね、最後にまわりを縁取る */
function board(w, h, ox, oy, k) {
  const px = new Array(w * h).fill(null);
  const put = (x, y, c) => { if (x >= 0 && y >= 0 && x < w && y < h) px[y * w + x] = c; };
  /** かたむけられる楕円。球のように陰をつける */
  const ell = (cx, cy, rx, ry, rot, ramp, o = {}) => {
    cx = ox + cx * k; cy = oy + cy * k; rx = Math.max(1.1, rx * k); ry = Math.max(1.1, ry * k); const R = Math.max(rx, ry) + 2, c = Math.cos(rot), s = Math.sin(rot);
    for (let y = Math.floor(cy - R); y <= cy + R; y++) for (let x = Math.floor(cx - R); x <= cx + R; x++) {
      const dx = x + .5 - cx, dy = y + .5 - cy, u = (dx * c + dy * s) / rx, v = (-dx * s + dy * c) / ry, d = u * u + v * v;
      if (d > 1) { if (o.rim && Math.hypot(u * rx, v * ry) < Math.hypot(u * rx, v * ry) / Math.sqrt(d) + 1 && px[y * w + x] && x >= 0 && x < w) put(x, y, rgb(o.rim)); continue; }
      if (o.clip && !o.clip(x, y, u, v)) continue;
      const nx = u * c - v * s, ny = u * s + v * c; let t = .58 - nx * .16 - ny * .42 + (o.lift ?? 0); if (d > .72 && ny > .1) t -= .16;
      if (o.tex) t += o.tex(u, v, x, y); put(x, y, pick(ramp, t, x, y, .75));
    }
  };
  /** 太さの変わる線。首や羽根に使う */
  const tube = (pts, r0, r1, ramp, o = {}) => { const n = 26; for (let i = 0; i <= n; i++) { const t = i / n, q = (1 - t), P = pts.length === 3 ? [0, 1].map(a => q * q * pts[0][a] + 2 * q * t * pts[1][a] + t * t * pts[2][a]) : [0, 1].map(a => q ** 3 * pts[0][a] + 3 * q * q * t * pts[1][a] + 3 * q * t * t * pts[2][a] + t ** 3 * pts[3][a]); const r = r0 + (r1 - r0) * t; ell(P[0], P[1], r, r, 0, ramp, o); } };
  /** 三角形。くちばしに使う */
  const tri = (a, b, c, ramp, base = .6) => { const [A, B, C] = [a, b, c].map(([x, y]) => [ox + x * k, oy + y * k]), e = (p, q, x, y) => (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]), x0 = Math.min(A[0], B[0], C[0]), x1 = Math.max(A[0], B[0], C[0]), y0 = Math.min(A[1], B[1], C[1]), y1 = Math.max(A[1], B[1], C[1]); for (let y = Math.floor(y0); y <= y1; y++) for (let x = Math.floor(x0); x <= x1; x++) { const X = x + .5, Y = y + .5, p = e(A, B, X, Y), q = e(B, C, X, Y), r = e(C, A, X, Y); if (p >= 0 && q >= 0 && r >= 0 || p <= 0 && q <= 0 && r <= 0) put(x, y, pick(ramp, base - (Y - (y0 + y1) / 2) / (y1 - y0 + 1) * .7, x, y)); } };
  const box = (x, y, W, H, col) => { const X = Math.round(ox + x * k), Y = Math.round(oy + y * k), c = rgb(col); for (let j = 0; j < Math.max(1, Math.round(H * k)); j++) for (let i = 0; i < Math.max(1, Math.round(W * k)); i++) put(X + i, Y + j, c); };
  const done = () => { const [c, g] = canvas(w, h), im = g.createImageData(w, h), I = rgb(INK), at = (x, y) => x >= 0 && y >= 0 && x < w && y < h && px[y * w + x]; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = at(x, y) || (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1) ? I : null); if (p) { const i = (y * w + x) * 4; im.data[i] = p[0]; im.data[i + 1] = p[1]; im.data[i + 2] = p[2]; im.data[i + 3] = 255; } } g.putImageData(im, 0, 0); return c; };
  return { ell, tube, tri, box, done, k };
}
function eye(b, x, y, big) {
  const k = b.k; if (big) { b.ell(x, y, 6.4, 6.4, 0, ['#d8c8b8', '#ffffff', '#ffffff', '#ffffff'], { rim: INK, lift: .3 }); b.ell(x + .8, y + .3, 3.7, 3.9, 0, [INK, INK]); b.box(x + 1.2, y - 2.6, Math.max(1 / k, 1.7), Math.max(1 / k, 1.7), '#ffffff'); }
  else { b.ell(x, y, Math.max(1.4 / k, 2.5), Math.max(1.8 / k, 3.3), 0, [INK, INK]); b.box(x - .1, y - 2.6, Math.max(1 / k, 1.5), Math.max(1 / k, 1.5), '#ffffff'); }
}
function bill(b, x, y, long, open, col = BEAK) {
  const L = long ? 23 : 10, o = open ? 4.4 : 0;
  if (long) { b.tri([x - 2, y - 5 - o * .5], [x + L, y + 1 - o], [x - 2, y + 2 - o * .2], col, .72); b.tri([x - 2, y + 1 + o * .3], [x + L - 4, y + 3 + o], [x - 2, y + 5 + o * .4], col, .3); }
  else { b.tri([x - 2, y - 5 - o * .4], [x + L, y + .6 - o], [x - 2, y + 1.6], col, .75); b.tri([x - 2, y + 1], [x + L - 3, y + 2.6 + o], [x - 2, y + 4.8 + o * .4], col, .3); }
}
const feather = (step, amp = .3) => (u, v) => (((v * step + Math.abs(((u * step * .8) % 1 + 1) % 1 - .5)) % 1 + 1) % 1 > .72 ? -amp : 0);

function draw(v, k, pose) {
  const q = genome(v), C = COLORS[q.color], rim = C[0], open = pose.sing, up = pose.up ? 1 : 0, w = Math.ceil(128 * k) + 6, h = Math.ceil(134 * k) + 6, ox = Math.round(58 * k) + 2, oy = h - 3, b = board(w, h, ox, oy, k), pale = q.color === 0 ? ['#a898c8', '#d6cce8', '#f4ecf8', '#ffffff'] : CREAM, big = q.eye;
  const leg = (x, len, t = 1.5) => { b.tube([[x, -len], [x + 1, -len / 2], [x, -1.5]], t, t, LEG); b.ell(x + 2.6, -1.4, 5.2, 1.7, 0, LEG); };
  if (q.body === 0) {                                           // まんまる
    leg(-7, 9, 1.8); leg(7, 9, 1.8); b.ell(-26, -33, 9, 5, .5, C, { lift: -.1 });
    if (q.crest) for (const [x, a, l] of [[-7, -.5, 11], [0, -.05, 15], [7, .4, 11]]) b.ell(x + a * 8, -62 - l * .25, 3.6, l * .62, a, q.color === 3 ? BEAK : COMB, { rim });
    b.ell(0, -35, 28, 28, 0, C); b.ell(8, -24, 17, 15, -.15, pale, { lift: .08 });
    b.ell(-14, -31 - up * 7, 12, 8.5, up ? -.75 : .45, C, { rim, tex: feather(2.2) }); bill(b, 24, -38, q.beak, open); eye(b, big ? 12 : 13, -44, big); if (!big) b.ell(17, -34, 4, 2.4, 0, ['#ff8c8c', '#ffa8a0']);
  } else if (q.body === 1) {                                    // 立った体
    b.ell(-9, -3, 8, 3.2, 0, LEG); b.ell(9, -3, 8, 3.2, 0, LEG); b.ell(-19, -9, 7, 9, .6, C, { lift: -.2 });
    if (q.crest) { b.tri([-20, -70], [-19, -98], [-3, -83], C, .5); b.tri([21, -70], [23, -98], [6, -83], C, .72); }
    b.ell(0, -45, 26, 42, 0, C); b.ell(6, -33, 18, 27, -.05, pale, { lift: .08, tex: big ? (u, v) => { const r = Math.floor(v * 4.2 + 9), z = ((u * 3.2 + r * .5) % 1 + 1) % 1; return Math.abs(z - .5) < .17 && ((v * 4.2 + 9) % 1) > .5 ? -.55 : 0; } : null });
    b.ell(-21, -40 - up * 6, 8, up ? 21 : 24, up ? .85 : .16, C, { rim, lift: -.06, tex: feather(3.4) }); if (up) b.ell(26, -44, 6.5, 19, -.75, C, { rim });
    if (big) { b.ell(-5, -66, 12, 12.5, 0, pale, { lift: .12 }); b.ell(14, -66, 11, 12.5, 0, pale, { lift: .12 }); eye(b, -4, -67, 1); eye(b, 14, -67, 1); if (q.beak) bill(b, 8, -58, 1, open); else { b.tri([1, -61], [10, -61], [6, open ? -47 : -51], BEAK, .7); } }
    else { b.ell(12, -65, 13, 11, .15, pale, { lift: .12 }); bill(b, 24, -64, q.beak, open); eye(b, 13, -70, 0); }
  } else if (q.body === 2) {                                    // 横長の体と尾羽
    leg(-8, 15, 1.9); leg(8, 15, 1.9);
    for (const [x, y, r, a, i] of [[-41, -46, 17, .95, 0], [-38, -57, 18, 1.25, 1], [-29, -64, 17, 1.6, 2]]) b.ell(x, y, r, 6.4, a, v === ID.hen ? [COLORS[5], COLORS[4], COLORS[7]][i] : v === ID.fire ? [COLORS[1], BEAK, C][i] : C, { rim, lift: i * .05 - .12 });
    b.tube([[6, -34], [20, -42], [19, -62]], 18, 11.5, C); b.ell(-5, -34, 31, 22, .08, C); b.ell(14, -30, 13, 14, .3, pale, { lift: .05 });
    if (q.crest) { b.ell(10, -82, 5, 6.5, -.3, COMB); b.ell(18, -85, 5, 8, 0, COMB); b.ell(26, -81, 4.6, 6, .3, COMB); }
    b.ell(19, -68, 14, 13.5, 0, C); if (q.crest) b.ell(27, -53, 3.6, 7, 0, COMB); bill(b, 30, -68, q.beak, open); eye(b, 22, -71, big);
    b.ell(-11, -35 - up * 10, 18, up ? 10 : 12, up ? .8 : .12, C, { rim, tex: feather(3) }); if (up) b.ell(-19, -55, 8, 17, -.5, C, { rim, tex: feather(3) });
  } else {                                                      // 長い首と長い足
    leg(-4, 48, 1.7); if (pose.up) b.tube([[7, -46], [18, -36], [6, -30]], 1.7, 1.7, LEG); else leg(7, 48, 1.7);
    b.ell(-30, -58, 13, 6, .5, v === ID.crane ? COLORS[7] : C, { lift: -.12 }); b.ell(-24, -63, 12, 6, .3, C, { lift: -.05 });
    b.tube([[8, -62], [36, -66], [2, -94], [18, -108]], 9, 5, C); b.ell(-4, -61, 24, 16, .06, C); b.ell(5, -54, 13, 8, .1, pale, { lift: .06 });
    if (q.crest) { b.ell(12, -122, 2.6, 7, -.5, COMB); b.ell(18, -124, 2.8, 8, 0, COMB); b.ell(24, -121, 2.6, 6.5, .45, COMB); }
    b.ell(19, -111, 10.5, 9.5, 0, C); if (v === ID.flamingo) { b.tube([[27, -111], [38, -112], [39, -103]], 4.2, 3, BEAK); b.tube([[40, -106], [41, -101], [37, -97]], 3, 1.4, [INK, '#3a2a5c']); } else bill(b, 27, -110, q.beak, open); eye(b, big ? 20 : 22, -113, big);
    b.ell(-9, -63 - up * 9, 17, 10, up ? .75 : .1, C, { rim, tex: feather(3) }); if (up) b.ell(-17, -82, 8, 17, -.5, C, { rim, tex: feather(3) });
  }
  return { c: b.done(), ox, oy };
}
const store = new Map(), flip = o => { const [c, g] = canvas(o.c.width, o.c.height); g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(o.c, 0, 0); return { c, ox: c.width - o.ox, oy: o.oy }; };
/** 鳥の絵を返す。ox, oy は足もとの位置。dir が -1 なら左を向く */
export function bird(v, k = 1, { sing = false, up = false, dir = 1 } = {}) {
  k = Math.round(k * 40) / 40; const key = `${v}|${k}|${+sing}${+up}${dir}`; if (store.has(key)) return store.get(key);
  if (store.size > 900) store.clear(); const o = dir > 0 ? draw(v, k, { sing, up }) : flip(bird(v, k, { sing, up })); store.set(key, o); return o;
}
/** 形だけを1色で塗ったもの。化ける瞬間の光や、まだ見つけていない鳥の影に使う */
export function shade(v, k, col, o = {}) { const key = `${v}|${k}|${col}|${JSON.stringify(o)}`; if (store.has(key)) return store.get(key); const s = bird(v, k, o), [c, g] = canvas(s.c.width, s.c.height); g.drawImage(s.c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); const r = { ...s, c }; store.set(key, r); return r; }
export function put(g, o, x, y) { g.drawImage(o.c, Math.round(x - o.ox), Math.round(y - o.oy)); }
