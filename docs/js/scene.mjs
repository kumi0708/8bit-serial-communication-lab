// 6つの島の景色。どの島にも、鳥が帰る前（0）と帰った後（1）の2つの空がある
import { canvas, paint, pick, rgb, rect, noise, fbm, hash, bayer, INK } from './pix.mjs';
/** 画面の割り付け。lane: 波形の帯の上端、gy: 地面の高さ */
export const layout = (w, h) => { const lane = h - 76, gy = lane - 32; return { w, h, cx: w >> 1, lane, gy, W: Math.max(23, Math.min(34, Math.round(w / 13))) }; };

const NIGHT = ['#080a2c', '#101445', '#1c2263', '#2f3784', '#4c55a6', '#7d7fc4'], T = {
  farm: [
    { sky: ['#171a52', '#2a2a78', '#4a3c94', '#7a52a4', '#ae6ca8', '#d890a4'], stars: .4, cloud: .56, far: ['#2a2668', '#3a3480', '#54479a'], mid: ['#1c2258', '#28306c', '#384688'], grass: ['#1a2a56', '#254468', '#36647c', '#5a8c90'], rock: ['#14143e', '#22205a', '#383078', '#56489a'], tint: [30, 24, 90, .5] },
    { sky: ['#1e86d8', '#3fb0ea', '#7dd6ee', '#c4f0dc', '#fff0b4', '#ffd27c', '#ffac68'], cloud: .53, sun: { x: .3, y: .8, r: 27, c: ['#ffb43c', '#ffe27a', '#fffbe0', '#ffffff'], rays: 18 }, far: ['#5ea0c8', '#84c4d4', '#b4e4d4'], mid: ['#2f8f7c', '#54b878', '#96d878'], grass: ['#1f7a4c', '#3aa84c', '#7cd050', '#d4f078'], rock: ['#5a2c4c', '#8c4850', '#c0705c', '#eca878'], tint: [255, 190, 90, .1] }],
  forest: [
    { sky: ['#4c2484', '#8c3490', '#d84480', '#fc6460', '#ff8c4c', '#ffb850'], cloud: .52, sun: { x: .36, y: .62, r: 33, c: ['#ffa040', '#ffd458', '#fff0a0', '#fffce0'], rays: 14 }, far: ['#9a3c84', '#c45484', '#ee7c80'], mid: ['#5c2468', '#7c3274', '#a84c80'], grass: ['#5a2458', '#8c3a5c', '#c45c58', '#f49858'], rock: ['#38163e', '#5a2450', '#8a3a5c', '#bc5c64'], tint: [255, 90, 60, .32] },
    { sky: NIGHT, stars: 1, milky: 1, moon: { x: .7, y: .3, r: 19 }, far: ['#1a2260', '#263278', '#3c4c96'], mid: ['#0e1a48', '#16285c', '#234074'], grass: ['#0e2a4c', '#16465c', '#23686c', '#4aa088'], rock: ['#0c0e34', '#161a4c', '#242e6c', '#3c4c90'], tint: [20, 40, 120, .38], glow: 1 }],
  ice: [
    { sky: ['#a86a94', '#cc8898', '#eaa89c', '#fcc8a4', '#ffe4b8', '#fff4d8'], cloud: .5, sun: { x: .32, y: .4, r: 25, c: ['#ff9470', '#ffbc80', '#ffe8b0', '#ffffff'] }, far: ['#d08ca4', '#e8acb0', '#fcd0c0'], mid: ['#a884b0', '#c8a4c0', '#ecd0d4'], grass: ['#c08cac', '#e0b4c0', '#fadcd4', '#fffaf0'], rock: ['#6a4c84', '#9470a0', '#c49cb8', '#ecc8cc'], tint: [255, 170, 130, .26], snow: 1 },
    { sky: ['#050c30', '#0a1c4c', '#0f3466', '#1a5480', '#2c7c98', '#5cb0b0'], stars: .8, aurora: 1, far: ['#1c4a78', '#2c6c94', '#58a0b8'], mid: ['#1e5c8c', '#3c8cb4', '#84ccdc'], grass: ['#3c80b4', '#74b8dc', '#bce8f4', '#ffffff'], rock: ['#10285c', '#1c4884', '#3478ac', '#6cb4d4'], tint: [20, 110, 160, .2], snow: 1 }],
  tropic: [
    { sky: ['#4c5c84', '#6880a0', '#8ca4b8', '#b0c4cc', '#d0dcdc'], cloud: .4, flakes: 1, far: ['#5c7494', '#7890a8', '#a0b4c0'], mid: ['#3c6480', '#54809a', '#7ca4b4'], grass: ['#7c8ca8', '#a4b4c4', '#d0dce0', '#f4fafa'], rock: ['#3c4468', '#586084', '#8088a0', '#b0b8c4'], tint: [120, 150, 190, .42] },
    { sky: ['#0e78d4', '#18a0ec', '#40c8f4', '#84e6f0', '#c4f8e4', '#fff8d0'], cloud: .55, sun: { x: .72, y: .2, r: 16, c: ['#ffd84a', '#fff4a0', '#ffffff'] }, far: ['#28a8b8', '#50ccbc', '#94ecc4'], mid: ['#108ca0', '#20b8b4', '#68e4c8'], grass: ['#d49048', '#f0bc64', '#ffe094', '#fff6cc'], rock: ['#7c3c58', '#b46058', '#e49060', '#ffc47c'], tint: [255, 220, 120, .06], palm: 1 }],
  storm: [
    { sky: ['#0c1430', '#182444', '#283c5c', '#3c5874', '#5c7c8c', '#80a09c'], cloud: .36, dark: 1, rain: 1, far: ['#1c3450', '#2a4864', '#40647c'], mid: ['#142c48', '#20445c', '#346474'], grass: ['#16344c', '#244c58', '#3a6c68', '#64948c'], rock: ['#0c1430', '#182444', '#2c3c60', '#4c5c80'], tint: [20, 40, 80, .45], glow: 1 },
    { sky: ['#3468d4', '#6c90ec', '#b0b0f4', '#f0b8dc', '#ffc4b0', '#ffe09c', '#fff4c0'], cloud: .52, sun: { x: .34, y: .86, r: 30, c: ['#ff9c4c', '#ffcf5c', '#fff4a8', '#ffffff'], rays: 20 }, bow: 1, far: ['#8490d8', '#acb0e8', '#dcccec'], mid: ['#4c84b8', '#74acc8', '#b0dcd4'], grass: ['#2c7c6c', '#48a86c', '#8cd074', '#dcf09c'], rock: ['#4c3868', '#745080', '#a8748c', '#e0a89c'], tint: [255, 190, 140, .12] }],
  volcano: [
    { sky: ['#1c0c24', '#40142c', '#741c30', '#b03030', '#e85c30', '#ffa040'], cloud: .42, ember: 1, far: ['#40142c', '#5c1c34', '#84283c'], mid: ['#2c1028', '#441830', '#6c2438'], grass: ['#2c1428', '#482034', '#743440', '#b05448'], rock: ['#180a20', '#2c1230', '#481c3c', '#742c44'], tint: [200, 40, 20, .3], lava: 1 },
    { sky: ['#0a1040', '#161c60', '#2c2c84', '#5040a0', '#8058b4', '#c080c0'], stars: 1, milky: .7, moon: { x: .3, y: .24, r: 15 }, far: ['#28286c', '#383c88', '#5860a8'], mid: ['#1c2058', '#2a3274', '#445094'], grass: ['#5468ac', '#8ca4d8', '#c8dcf8', '#ffffff'], rock: ['#14163e', '#222860', '#3a4488', '#6474b4'], tint: [40, 50, 140, .3], glow: 1, snow: 1 }],
};
export const theme = (k, v) => T[k][v];

function sky(P, w, h, hz, seed) {
  const S = P.sun, M = P.moon, sx = S ? S.x * w : 0, sy = S ? S.y * hz : 0, mx = M ? M.x * w : 0, my = M ? M.y * hz : 0;
  return paint(w, h, (x, y) => {
    let v = Math.min(1, y / hz) * .97;
    if (P.bow) { const d = Math.hypot(x - w * .62, (y - hz * 1.02) * 1.02) - hz * .74; if (d > 0 && d < 15 && bayer(x, y) < .8) return rgb(['#c89cf4', '#8cc4ff', '#9cecc0', '#fff09c', '#ffb884', '#ff8c94'][d / 2.5 | 0]); }
    if (S) { const dx = x + .5 - sx, dy = y + .5 - sy, r = Math.hypot(dx, dy); if (r < S.r) return pick(S.c, .92 - (dy / S.r + 1) * .28, x, y); const ray = S.rays && Math.sin(Math.atan2(dy, dx) * S.rays) > .25 ? .11 : 0; v += Math.max(0, 1 - r / (S.r * 4.6)) * .34 + ray * Math.max(0, 1 - r / (hz * 1.05)); }
    if (M) { const r = Math.hypot(x + .5 - mx, y + .5 - my); if (r < M.r) { const c = Math.hypot(x - mx + 6, y - my - 3) < 4.2 || Math.hypot(x - mx - 7, y - my + 5) < 3.2 || Math.hypot(x - mx - 3, y - my - 9) < 2.6; return pick(['#c4b88c', '#ecdca0', '#fff6cc', '#ffffff'], .8 - (x - mx + y - my) / M.r * .28 - (c ? .3 : 0), x, y); } v += Math.max(0, 1 - r / (M.r * 4)) * .3; if (r < M.r + 3) return rgb('#6a70c0'); }
    if (P.aurora) for (const [o, a, z] of [[0, .36, .3], [40, .56, .24]]) { const base = hz * (a + Math.sin(x / 34 + o) * .08 + Math.sin(x / 13 + o * 2) * .025), d = (base - y) / (hz * z); if (d > 0 && d < 1) { const m = (1 - d) * (.55 + noise(x / 3 + o, 2) * .7); if (m > bayer(x, y) * .85 + .12) return pick(['#1c8c8c', '#30d49c', '#8cffb4', '#e4ffd0'], m * 1.05 - (o ? .12 : 0), x, y); } }
    const cl = fbm(x / 42 + seed, y / 11 + seed * 3), th = P.cloud ?? 9; if (cl > th) { const m = (cl - th) * 4.2; v = P.dark ? v * .55 + m * .32 : v + m * .55 + .05; }
    if (P.milky) { const q = Math.max(0, 1 - Math.abs(y - (hz * .75 - x * .42)) / 36) * noise(x / 8, y / 8); v += q * .26 * P.milky; if (hash(x, y) > .996 - q * .02) return rgb(q > .3 ? '#ffffff' : '#a8b0f0'); }
    if (P.stars && y < hz * .8 && hash(x * 3 + 1, y) > 1 - .0045 * P.stars) return rgb(hash(x, y * 7) > .5 ? '#ffffff' : '#ffd9a0');
    return pick(P.sky, v, x, y, 1.05);
  });
}
/** 稜線。f(x) は地面からの高さ */
const ridge = (g, w, h, base, f, ramp, slope = 60) => g.drawImage(paint(w, h, (x, y) => { const d = y - (base - f(x)); if (d < 0) return; return d < 1 ? rgb(ramp.at(-1)) : pick(ramp, .8 - d / slope + (noise(x / 5, y / 4) - .5) * .35, x, y); }), 0, 0);
const wave = (w, s) => x => Math.sin(x / w * 5 + s) * 7 + Math.sin(x / w * 13 + s * 2) * 3 + noise(x / 6, s) * 4;

const conifer = (g, x, y, s, a, b, c) => { for (let r = 0; r < s; r++) { const e = r / s * s * .36 * (.62 + (r % 6) / 6 * .5) | 0; rect(g, x - e, y - s + r, e * 2 + 1, 1, r % 6 > 3 ? a : b); rect(g, x - e, y - s + r, Math.max(1, e * .55), 1, r % 6 > 3 ? b : c); } rect(g, x - 1, y, 3, 3, '#3a2038'); };
const palm = (g, x, y, s, lean) => {
  for (let i = 0; i < s; i++) { const t = i / s, X = x + Math.sin(t * 1.5) * lean; rect(g, X - 2, y - i, 5, 1, INK); rect(g, X - 1, y - i, 3, 1, i % 4 ? '#b46c48' : '#7c4038'); rect(g, X - 1, y - i, 1, 1, '#e49c60'); }
  const X = x + Math.sin(1.5) * lean, Y = y - s; for (const [a, l, c] of [[-2.7, 21, 0], [-.4, 21, 0], [-2.2, 19, 1], [-.95, 19, 1], [2.8, 17, 0], [.35, 17, 0], [-1.6, 13, 2]]) for (let i = 0; i < l; i++) { const px = X + Math.cos(a) * i, py = Y + Math.sin(a) * i + i * i / l * .72; rect(g, px - 1, py - 1, 3, 4 - (i / l * 2 | 0), INK); rect(g, px, py - 1, 2, 2 - (i > l * .8 ? 1 : 0), ['#1c8c5c', '#34b45c', '#8ce060'][c]); if (i % 3 === 0) rect(g, px, py + 1, 1, 3, '#0f6c54'); } rect(g, X - 3, Y + 1, 3, 3, '#7c3c38'); rect(g, X + 1, Y + 2, 3, 3, '#9c5440');
};
function props(g, k, v, w, gy, P) {
  const glow = P.glow ? '#ffd860' : '#8cc4dc', X = f => Math.round(f * w), wide = w > 150;
  if (k === 'farm') {
    if (wide) { const x = X(.1), y = gy; rect(g, x, y - 26, 34, 27, INK); g.drawImage(paint(32, 25, (a, b) => a % 6 === 5 ? rgb('#8c1c38') : pick(['#a82440', '#dc4038', '#ff7050'], .8 - a / 50, a, b)), x + 1, y - 25); for (let r = 0; r < 14; r++) { rect(g, x + 14 - r - (r > 9 ? 2 : 0), y - 40 + r, 6 + r * 2 + (r > 9 ? 4 : 0), 1, INK); if (r) rect(g, x + 15 - r, y - 40 + r, 4 + r * 2, 1, r % 4 === 3 ? '#4c2c5c' : '#745090'); } rect(g, x + 10, y - 16, 14, 17, '#fff4dc'); rect(g, x + 12, y - 14, 10, 15, '#7c1834'); for (let i = 0; i < 10; i++) { rect(g, x + 12 + i, y - 14 + i * 1.4, 1, 2, '#fff4dc'); rect(g, x + 21 - i, y - 14 + i * 1.4, 1, 2, '#fff4dc'); } }
    for (let i = 0; i < (wide ? 9 : 4); i++) { const x = X(.03) + i * 11, h = 11 + hash(i, 4) * 6 | 0; if (wide && i > 0 && i < 4) continue; rect(g, x, gy - h, 1, h + 2, '#1f7a4c'); rect(g, x - 2, gy - h - 3, 5, 5, '#ffc42e'); rect(g, x - 3, gy - h - 2, 7, 3, '#ffc42e'); rect(g, x - 1, gy - h - 2, 3, 3, '#7c3c28'); rect(g, x + 1, gy - 5, 2, 1, '#54b878'); }
  } else if (k === 'forest') {
    for (const [f, s] of wide ? [[.97, 52], [.9, 38], [.83, 60], [.76, 30], [.05, 26], [.12, 18]] : [[.96, 46], [.84, 32], [.05, 20]]) conifer(g, X(f), gy, s, P.mid[0], P.grass[1], P.grass[2]);
    if (wide) { const x = X(.68), y = gy; rect(g, x, y - 17, 28, 18, INK); g.drawImage(paint(26, 16, (a, b) => b % 4 === 3 ? rgb('#5c2c34') : pick(['#8c4c3c', '#bc7448', '#e0a060'], .8 - a / 40, a, b)), x + 1, y - 16); for (let r = 0; r < 11; r++) { rect(g, x + 11 - r * 1.3, y - 28 + r, 6 + r * 2.6, 1, r % 3 ? '#4c3468' : '#6c4c88'); } rect(g, x + 5, y - 12, 7, 7, glow); rect(g, x + 8, y - 12, 1, 7, INK); rect(g, x + 17, y - 11, 6, 12, '#5c2c34'); rect(g, x + 20, y - 34, 4, 9, '#7c5468'); }
    for (const f of [.2, .3, .6]) { rect(g, X(f), gy - 3, 2, 4, '#fff4dc'); rect(g, X(f) - 2, gy - 6, 6, 3, '#f04858'); rect(g, X(f) - 1, gy - 7, 4, 1, '#f04858'); rect(g, X(f), gy - 6, 1, 1, '#ffffff'); }
  } else if (k === 'ice') {
    if (wide) { const x = X(.2), r = 21; g.drawImage(paint(r * 2 + 2, r + 2, (a, b) => { const d = Math.hypot(a - r - .5, (b - r - 1) * 1.08); if (d > r) return; if (d > r - 1) return rgb(INK); return b % 6 === 5 || (a + (b / 6 & 1) * 5) % 10 === 9 ? rgb('#7cb4d8') : pick(['#a8d8ec', '#dcf4fc', '#ffffff'], .9 - a / 60, a, b); }), x - r, gy - r - 1); rect(g, x + 8, gy - 12, 14, 13, INK); rect(g, x + 10, gy - 10, 10, 11, '#24406c'); rect(g, x + 8, gy - 13, 14, 2, '#ffffff'); }
    for (const [f, a] of [[.03, 15], [.07, 24], [.95, 9]]) for (let r = 0; r < a; r++) { const e = r * .34 | 0; rect(g, X(f) - e - 1, gy - a + r, e * 2 + 3, 1, INK); rect(g, X(f) - e, gy - a + r, e * 2 + 1, 1, '#8cd4ec'); rect(g, X(f) - e, gy - a + r, e + 1, 1, '#e4fbff'); }
  } else if (k === 'tropic') {
    palm(g, X(wide ? .9 : .93), gy + 1, wide ? 62 : 46, -16); if (wide) palm(g, X(.79), gy + 1, 42, 13);
    for (const f of [.06, .16, .7]) { rect(g, X(f), gy - 5, 1, 6, '#1c8c5c'); for (const [a, b] of [[-2, -7], [1, -7], [-1, -9], [-1, -5]]) rect(g, X(f) + a, gy + b, 2, 2, '#ff4c7c'); rect(g, X(f), gy - 7, 1, 1, '#ffe45c'); }
  } else if (k === 'storm') {
    const x = X(wide ? .13 : .1), H = 74; for (let r = 0; r < H; r++) { const e = 6 + r * .07; rect(g, x - e - 1, gy - H + r, e * 2 + 2, 1, INK); const c = (r / 13 | 0) & 1 ? ['#f05048', '#b42840'] : ['#ffffff', '#b8c4dc']; rect(g, x - e, gy - H + r, e * 2, 1, c[0]); rect(g, x + e * .3, gy - H + r, e * .7, 1, c[1]); } rect(g, x - 9, gy - H - 2, 18, 3, INK); rect(g, x - 5, gy - H - 12, 10, 10, INK); rect(g, x - 4, gy - H - 11, 8, 9, '#ffe88c'); rect(g, x - 1, gy - H - 11, 2, 9, '#ffffff'); for (let r = 0; r < 6; r++) rect(g, x - 1 - r, gy - H - 18 + r, 2 + r * 2, 1, r ? '#d83848' : INK); rect(g, x - 2, gy - 11, 5, 12, '#4c2440');
  } else {
    for (const [f, s] of wide ? [[.94, 26], [.86, 17], [.06, 14]] : [[.95, 18]]) for (let r = 0; r < s; r++) { const e = r * .42 + noise(r / 3, f * 9) * 3 | 0; rect(g, X(f) - e - 1, gy - s + r, e * 2 + 3, 1, INK); rect(g, X(f) - e, gy - s + r, e * 2 + 1, 1, P.rock[1]); rect(g, X(f) - e, gy - s + r, e * .7 + 1, 1, P.rock[3]); }
  }
}
/** 島1つ分の景色。side は中央がどちら側か（左の島なら1、右の島なら-1） */
export function land(k, v, w, L, side) {
  const P = T[k][v], h = L.h, gy = L.gy, hz = gy, [c, g] = canvas(w, h), seed = k.length * 3 + v * 7 + (side > 0 ? 2 : 5);
  g.drawImage(sky(P, w, h, hz, seed), 0, 0);
  const far = wave(w, seed); if (k === 'volcano') { const px = w * .66, f = x => { const d = Math.abs(x - px); return Math.max(18 + far(x) * .6, d < 10 ? 74 + (d < 6 ? -3 : 0) : 82 - d * (.98 - Math.min(.45, d / 200))); }; ridge(g, w, h, gy, f, P.far, 80);
    g.drawImage(paint(w, h, (x, y) => { const d = y - (gy - f(x)); if (d < 0) return; const r = Math.abs(x - px - Math.sin(y / 7) * 3 - (y - gy + 74) * .12); if (P.lava && r < 3.2 - d * .02 && d < 60) return rgb(r < 1 ? '#fff0a0' : r < 2.2 ? '#ffb030' : '#f04c28'); if (P.snow && d < 16 + noise(x / 4, 1) * 12 && Math.abs(x - px) < 20 + d * .9 && d < 27 - Math.abs(x - px) * .3 + noise(x / 3, 2) * 8) return pick(['#8ca4dc', '#dce8ff', '#ffffff'], .9 - (x - px + 30) / 90, x, y); }), 0, 0); }
  else if (k === 'ice') ridge(g, w, h, gy, x => { const a = x / w * 7 + seed, q = Math.floor(a), t = a - q; return 12 + hash(q, 3) * 40 * Math.min(1, Math.min(t, 1 - t) * 4.5) + (t > .5 ? -4 : 0); }, P.far, 50);
  else if (k === 'tropic') { ridge(g, w, h, gy, x => Math.max(0, 34 - Math.abs(x - w * .22) * .7 + noise(x / 7, 3) * 6), P.far, 40); g.drawImage(paint(w, 22, (x, y) => y < 1 ? rgb('#ffffff') : pick(P.mid, .2 + y / 22 * .7 + (noise(x / 9, y * 1.3) > .66 ? .3 : 0), x, y)), 0, gy - 17); }
  else ridge(g, w, h, gy, x => 30 + far(x) * 1.7, P.far, 60);
  if (k !== 'tropic') ridge(g, w, h, gy, x => 12 + wave(w, seed + 4)(x), P.mid, 34);
  props(g, k, v, w, gy, P); g.globalCompositeOperation = 'source-atop'; const near = canvas(w, h); props(near[1], k, v, w, gy, P); near[1].globalCompositeOperation = 'source-in'; near[1].fillStyle = `rgba(${P.tint})`; near[1].fillRect(0, 0, w, h); g.drawImage(near[0], 0, 0); g.globalCompositeOperation = 'source-over';
  // 手前の地面と崖。中央の側は海へ落ちる
  g.drawImage(paint(w, L.lane - gy + 6, (x, y0) => {
    const y = y0 - 3, e = side > 0 ? w - x : x + 1, cut = 7 + noise(y0 / 4, seed) * 5 + y0 * .12, top = noise(x / 5, seed) * 2 - (hash(x, 3) > .7 ? 2 : 0); if (e < cut || y < top - 1) return; if (e < cut + 1) return rgb(INK);
    const cap = 6 + noise(x / 4, 8) * 5; if (y < top + 1) return rgb(P.grass[3]); if (y < cap) return pick(P.grass, .95 - (y - top) / cap * .8, x, y); if (y < cap + 1) return rgb(P.rock[0]);
    const cr = noise(x / 9, y / 4 + seed); return pick(P.rock, .72 - y / 46 + (cr - .5) * .9 + (e < cut + 3 ? .3 : 0), x, y);
  }), 0, gy - 3);
  return c;
}
/** 海の中。ここを波形が走る */
export const sea = (w, h) => paint(w, h, (x, y) => y < 2 ? rgb(y ? '#2c3c98' : '#8cc4f4') : pick(['#0d0a2a', '#120f38', '#1a1850', '#252a70'], .95 - y / 26 + (noise(x / 13, y / 3) - .5) * .4, x, y));
