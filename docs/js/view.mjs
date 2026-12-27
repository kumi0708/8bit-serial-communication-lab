// 画面。ゲームの状態を読んで描くだけで、規則には触れない
import { canvas, rect, text, tiny, tinyWidth, light, noise, hash, INK, CREAM, CORAL, MINT, GOLD } from './pix.mjs';
import { layout, land, sea, theme } from './scene.mjs'; import { bird, shade, put } from './birds.mjs'; import { nameOf, sizeOf } from './genome.mjs';
import { out, back, at, progress, LEAD, RES, HIGH, READ } from './core.mjs'; import { bitAt } from './link.mjs'; import { L, lang } from './i18n.mjs';
const STRIPS = 24, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), RED = 24, TEAL = 32, HERO = 28;

export class View {
  constructor(c) { this.c = c; this.g = c.getContext('2d'); this.fx = []; this.t = 0; this.title = false; this.pop = [0, 0]; this.size = [1, 1]; this.enter = 99; this.shake = 0; this.flash = 0; }
  /** 画面の点を、必ず整数倍で拡大する */
  resize(w, h) {
    const d = devicePixelRatio || 1, W = w * d, H = h * d, tall = H > W, k = Math.max(1, Math.floor(Math.min(W / (tall ? 186 : 380), H / (tall ? 330 : 228))));
    this.w = Math.ceil(W / k); this.h = Math.ceil(H / k); this.c.width = this.w; this.c.height = this.h; this.g.imageSmoothingEnabled = false; this.css = k / d; this.c.style.width = this.w * k / d + 'px'; this.c.style.height = this.h * k / d + 'px'; this.L = layout(this.w, this.h); this.tall = tall; if (this.s) this.build();
  }
  build() { const { left, right } = this.s.l, w = this.L.cx, key = [left, right, this.w, this.h].join(); if (this.key === key) return; this.key = key; this.half = [[0, 1].map(v => land(left, v, w, this.L, 1)), [0, 1].map(v => land(right, v, this.w - w, this.L, -1))]; this.names = [left, right]; this.sea = sea(this.w, this.h - this.L.lane); }
  set(s) { this.s = s; this.fx = []; this.sky = 0; this.fin = 0; this.enter = 0; this.size = [sizeOf(s.a[1]), sizeOf(s.b[1])]; this.banner = null; if (this.w) this.build(); }
  x(side) { const f = this.title && !this.tall ? .4 : this.tall ? .5 : .6; return Math.round(side ? this.w - this.L.cx * f : this.L.cx * f); }
  y(v) { return Math.round(this.L.lane + 31 - clamp(v / HIGH, -.25, 1.25) * 22); }

  event(e, s) {
    const { cx, lane, gy } = this.L;
    if (e.type === 'trade') { this.enter = 0; this.banner = null; }
    if (e.type === 'read') {
      this.pop = [7, 7]; this.fx.push({ k: 'digit', x: cx, y: this.y(e.volt) - 14, v: e.got, ok: e.ok, vx: 0, vy: -1.1, life: 34 });
      if (!e.ok) this.shake = 7; if (e.k !== 0) this.pop = e.k === 1 ? [5, 5] : [2, 2];
      for (let i = 0; i < (e.got ? 7 : 2); i++) this.fx.push({ k: 'dot', x: cx, y: this.y(e.volt), vx: Math.random() * 3 - .6, vy: -Math.random() * 2, life: 18, c: e.ok ? GOLD : '#ff3c5c' });
    }
    if (e.type === 'byte') for (const q of [0, 1]) { this.pop[q] = 12; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; this.fx.push({ k: 'dot', x: this.x(q), y: gy - 40, vx: Math.cos(a) * 3, vy: Math.sin(a) * 3, life: 24, c: q || e.ok ? [MINT, GOLD, CREAM][i % 3] : [CORAL, GOLD, CREAM][i % 3], drag: .92 }); } }
    if (e.type === 'bolt') { this.flash = 5; this.bolt = { t: 12, seed: s.t }; }
    if (e.type === 'wrong') this.banner = { k: 'wrong', list: e.list, a: s.b[0], lv: s.b[1] };
    if (e.type === 'again') this.banner = null;
    if (e.type === 'home') { this.homeAt = this.t; if (!s.l.loop) this.banner = { k: 'home', a: s.b[0], b: s.a[0] }; }
    if (e.type === 'clear') this.fin = 1;
  }
  tick(s) {
    this.t++; this.enter++; this.shake = Math.max(0, this.shake - 1); this.flash = Math.max(0, this.flash - 1); if (this.bolt && !--this.bolt.t) this.bolt = null;
    for (const q of [0, 1]) { this.pop[q] = Math.max(0, this.pop[q] - 1); const to = sizeOf((q ? s.b : s.a)[1]); this.size[q] += (to - this.size[q]) * .35; }
    const p = progress(s); this.sky += clamp(p - this.sky, -1, .03);
    if (this.fin) { this.fin++; if (this.fin < 420 && this.fin % 11 === 0) { const d = Math.random() < .5 ? 1 : -1; this.fx.push({ k: 'bird', v: Math.random() * 256 | 0, d, x: d > 0 ? -14 : this.w + 14, y: this.L.gy * (.5 + Math.random() * .6), vx: d * (1.6 + Math.random() * 1.6), vy: -.3 - Math.random() * .3, life: 340, w: Math.random() * 9 }); } }
    if ((s.phase === 'home' || s.phase === 'clear') && !s.l.loop) for (const q of [0, 1]) { const n = this.t - this.homeAt; if (n % 9 === 0 && bitAt((q ? s.b : s.a)[2], n / 9 & 7)) this.fx.push({ k: 'note', x: this.x(q) + (q ? -26 : 26), y: this.L.gy - 90 * this.size[q], vx: q ? -.35 : .35, vy: -.9, life: 60, c: q ? MINT : GOLD }); }
    for (const f of this.fx) { f.x += f.vx; f.y += f.vy; f.life--; if (f.k === 'dot') { f.vy += .08; if (f.drag) { f.vx *= f.drag; f.vy *= f.drag; } } if (f.k === 'digit') f.vy *= .92; } this.fx = this.fx.filter(f => f.life > 0).slice(-420);
  }

  draw(s, o = {}) {
    const g = this.g, { w, h } = this, only = o.layer ?? 9; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); if (this.shake) g.translate((this.shake % 2 ? 1 : -1) * Math.ceil(this.shake / 3), 0);
    this.back(g, s); g.drawImage(this.sea, 0, this.L.lane); if (only > 0) this.weather(g, s); if (only > 0) { this.flock(g); this.birds(g, s); } this.registers(g, s, only > 1); if (only > 1) this.lanes(g, s); this.sparks(g); if (only > 1) this.hud(g, s); if (this.flash) { g.globalAlpha = this.flash / 11; rect(g, 0, 0, w, this.L.lane, '#e8f0ff'); g.globalAlpha = 1; }
  }
  /** 空と島。届いたビットの分だけ、中央から短冊が裏返る */
  back(g, s) {
    const { cx, lane } = this.L, rev = s.l.loop ? s.trade & 1 : 0, n = this.sky * STRIPS, [A, B] = this.half; g.drawImage(A[rev], 0, 0); g.drawImage(B[rev], cx, 0);
    const u = cx / STRIPS; for (let i = 0; i < STRIPS && i < n; i++) { const x0 = Math.round(i * u), x1 = Math.round((i + 1) * u), ww = x1 - x0; g.drawImage(A[1 - rev], cx - x1, 0, ww, lane, cx - x1, 0, ww, lane); g.drawImage(B[1 - rev], x0, 0, ww, lane, cx + x0, 0, ww, lane); }
    // めくれた瞬間だけ光り、境目には細い線を残す
    const m = Math.min(STRIPS, Math.ceil(n)), e = Math.round(m * u); if (m !== this.strip) { this.strip = m; this.lit = 4; } if (this.lit > 0) { this.lit--; g.globalAlpha = .75; const ww = Math.ceil(u); rect(g, cx - e, 0, ww, lane, '#ffffff'); rect(g, cx + e - ww, 0, ww, lane, '#ffffff'); g.globalAlpha = 1; } if (m && m < STRIPS) { rect(g, cx - e - 1, 0, 2, lane, CREAM); rect(g, cx + e, 0, 2, lane, CREAM); }
    rect(g, cx - 1, 0, 2, lane, INK); this.now = [this.sky > .5 ? 1 - rev : rev, this.sky > .5 ? 1 - rev : rev];
    if (this.fin) for (const q of [0, 1]) { g.globalAlpha = .5 + Math.sin(this.t / 14) * .15; g.drawImage(light(q ? '#8cf0ff' : '#fff0a0', 92), this.x(q) - 92, this.L.gy - 140); g.globalAlpha = 1; }
  }
  weather(g, s) {
    const { cx, gy } = this.L, t = this.t; for (const q of [0, 1]) { const P = theme(this.names[q], this.now[q]), x0 = q ? cx + 2 : 0, W = cx - 3;
      const rain = P.rain, snow = P.snow || P.flakes, ember = P.ember, n = Math.round(W / (rain ? 3.2 : 7)); if (rain || snow || ember) for (let i = 0; i < n; i++) { const r = hash(i, 5), z = hash(i, 9); if (rain) { const y = (i * 37 + t * (5 + r * 3)) % (gy + 20) - 10, x = ((i * 23.7 - y * .35 + t * .4) % W + W) % W; rect(g, x0 + x, y, 1, 5, r > .6 ? '#a8c8dc' : '#5c7c98'); } else if (snow) { const y = (i * 41 + t * (.35 + r * .5)) % gy, x = ((i * 29 + Math.sin(t / 40 + i) * 9) % W + W) % W; rect(g, x0 + x, y, z > .75 ? 2 : 1, z > .75 ? 2 : 1, '#ffffff'); } else { const y = gy - (i * 31 + t * (.5 + r)) % gy, x = ((i * 33 + Math.sin(t / 22 + i) * 8) % W + W) % W; rect(g, x0 + x, y, z > .7 ? 2 : 1, 1, z > .4 ? '#ffb040' : '#ff5c38'); } }
      if (this.names[q] === 'farm' && !this.tall) this.mill(g, x0 + W * .3, gy, t, this.now[q]); if (this.names[q] === 'storm' && !this.now[q]) { const X = x0 + Math.round((W > 150 ? .13 : .1) * cx), a = t / 50; g.globalAlpha = .2; g.fillStyle = '#fff4b0'; for (const b of [a, a + Math.PI]) { g.beginPath(); g.moveTo(X, gy - 81); g.lineTo(clamp(X + Math.cos(b) * 260, x0, x0 + W), gy - 92 + Math.sin(b) * 24); g.lineTo(clamp(X + Math.cos(b) * 260, x0, x0 + W), gy - 66 + Math.sin(b) * 24); g.fill(); } g.globalAlpha = 1; } }
    if (this.bolt) { let x = cx * (.25 + hash(this.bolt.seed) * 1.5); g.fillStyle = '#fffce0'; for (let y = 0; y < gy; y += 5) { const n = x + (hash(this.bolt.seed, y) - .5) * 15; for (let i = 0; i < 5; i++) g.fillRect(Math.round(x + (n - x) * i / 5) - 1, y + i, this.bolt.t > 6 ? 3 : 1, 1); x = n; } }
  }
  mill(g, x, gy, t, day) { x |= 0; const y = gy - 37, c = day ? ['#fff4dc', '#dcb494', '#ff7a58'] : ['#6c6498', '#48407c', '#5c3468']; for (let i = 0; i < 38; i++) { const e = 4 + i * .11; rect(g, x - e - 1, y + i, e * 2 + 2, 1, INK); rect(g, x - e, y + i, e * 2, 1, c[0]); rect(g, x + e * .2, y + i, e * .8, 1, c[1]); } for (let i = 0; i < 6; i++) rect(g, x - i, y - 6 + i, i * 2 + 1, 1, c[2]); for (let k = 0; k < 4; k++) { const a = t / 45 + k * 1.571; for (let i = 3; i < 21; i++) rect(g, x + Math.cos(a) * i - (i > 6 ? 1 : 0), y + 1 + Math.sin(a) * i - (i > 6 ? 1 : 0), i > 6 ? 3 : 1, i > 6 ? 3 : 1, i % 5 ? c[0] : INK); } }

  birds(g, s) {
    const { gy } = this.L, beat = s.phase === 'run' ? Math.max(0, Math.sin((s.pos % 1 + 1) % 1 * Math.PI)) : 0;
    // 前の交換で来た鳥は、島に残って見物している
    if (!s.l.loop) for (let k = 0; k < s.trade; k++) for (const q of [0, 1]) { const v = q ? s.l.trades[k].a : s.l.trades[k].b, x = q ? this.w - this.L.cx * (this.tall ? .13 : .22) : this.L.cx * (this.tall ? .13 : .22), hop = Math.abs(Math.sin(this.t / 13 + q)) * 3 * (this.fin || beat > .6 ? 1 : 0); put(g, bird(v[0], .36, { dir: q ? -1 : 1, up: this.fin && this.t % 16 < 8 }), x, gy + 1 - hop); }
    for (const q of [0, 1]) {
      const v = q ? s.b : s.a, k = this.size[q], dir = q ? -1 : 1, pop = this.pop[q], n = this.t - (this.homeAt ?? 0), happy = (s.phase === 'home' || s.phase === 'clear') && this.t - this.homeAt < 9e9, on = happy && bitAt(v[2], Math.floor(n / 9) & 7);
      const come = this.enter < 40 && !s.l.loop ? (1 - this.enter / 40) : 0, x = this.x(q) - dir * come * 110, y = gy + 1 - (come ? Math.abs(Math.sin(come * 9)) * 14 : 0) - (happy ? Math.abs(Math.sin(n / 9 * Math.PI / 2)) * 9 : 0) - Math.round(pop > 0 && s.phase === 'run' ? Math.sin(pop / 12 * Math.PI) * 5 : beat * 1.5);
      const pose = { dir, sing: !!on || pop > 8, up: happy && n % 18 < 9 }; g.globalAlpha = .3; g.fillStyle = '#0c0828'; const sw = 24 * k; g.fillRect(x - sw | 0, gy, sw * 2 | 0, 2); g.globalAlpha = 1;
      put(g, bird(v[0], k, pose), x, y); if (pop >= 5 && s.phase !== 'home') { g.globalAlpha = pop > 9 || pop === 7 ? .95 : .5; put(g, shade(v[0], k, '#ffffff', pose), x, y); g.globalAlpha = 1; }
    }
  }
  /** 島の岩にはまった8つの明かり。自分から出たビットは朱、相手から来たビットは緑 */
  registers(g, s, show) {
    const { gy } = this.L; if (!show) return; const run = s.phase === 'run', n = run ? Math.floor(s.pos + .5) : s.list.length * 8, { k, bit } = at(s, clamp(n - (n % 8 === 0 && n > 0 && s.pos < n - .5 + .4 ? 1 : 0), 0, s.list.length * 8 - 1)), moved = n <= 0 ? 0 : n % 8 === 0 ? (s.pos - n + .5 < .4 || !run ? 8 : 0) : n % 8, u = this.tall ? 9 : 11, KIND = [L('種類', 'KIND'), L('レベル', 'LV'), L('声', 'SONG')][k];
    for (const q of [0, 1]) {
      const v = (q ? s.b : s.a)[k], lab = this.tall ? null : text(KIND, CREAM), num = String(v), nw = tinyWidth(num, this.tall ? 1 : 2), W = u * 8 + 3 + nw + 5 + (lab ? lab.width + 3 : 0); let x = Math.round(this.x(q) - W / 2); x = clamp(x, q ? this.L.cx + 4 : 2, (q ? this.w : this.L.cx) - W - 3); const y = gy + 11;
      rect(g, x - 2, y - 3, W + 3, 19, INK); if (lab) { g.drawImage(lab, x, y - 3); x += lab.width + 3; }
      for (let i = 0; i < 8; i++) { const mine = i < 8 - moved, col = mine !== !!q ? CORAL : MINT, b = bitAt(v, i), hot = this.pop[q] > 3 && i === 7; rect(g, x + i * u, y, u - 1, 13, b ? col : col === CORAL ? '#4c2044' : '#183c5c'); if (b) rect(g, x + i * u, y, u - 1, 2, '#ffffff'); if (hot) rect(g, x + i * u, y, u - 1, 13, '#ffffff'); tiny(g, b, x + i * u + (u - 4 >> 1), y + 4, b ? INK : '#8c80b8'); }
      tiny(g, num, x + u * 8 + 3, y + (this.tall ? 4 : 2), GOLD, this.tall ? 1 : 2);
    }
  }
  /** 海の中の3本の線。上が自分からの電圧、中がクロック、下が相手からの電圧 */
  lanes(g, s) {
    const { cx, lane, W } = this.L, { w } = this, N = s.list.length * 8, live = s.phase === 'run', hi = lane + 9, lo = lane + 31, hi2 = lane + 48, lo2 = lane + 64; g.drawImage(this.sea, 0, lane);
    const pos = s.pos, val = p => { let i = Math.floor((p + LEAD) * RES), k = 0; while (s.trace[i] === -1 && k++ < RES && i > 0) i--; return s.trace[i] ?? 0; };
    if (live) {
      for (let x = 0; x < cx; x++) { const n = Math.floor(pos + (cx - x) / W), b = out(s, n), c = back(s, Math.floor(pos - (cx - x) / W)), next = out(s, Math.floor(pos + (cx - x + 1) / W)); if (n >= 0 && n < N) { rect(g, x, b ? hi : lo, 1, b ? lo - hi + 2 : 2, b ? '#a03c58' : CORAL); if (b) rect(g, x, hi, 1, 2, '#ffb090'); if (b !== next) rect(g, x, hi, 1, lo - hi + 2, CORAL); } const m = Math.floor(pos - (cx - x) / W); if (m >= 0 && m < N) { rect(g, x, c ? hi2 : lo2, 1, c ? lo2 - hi2 + 2 : 2, c ? '#38b8a8' : MINT); if (c) rect(g, x, hi2, 1, 2, '#d8fff0'); } }
      for (let x = cx; x < w; x++) { const p = pos - (x - cx) / W, m = Math.floor(pos + (x - cx) / W), c = back(s, m); if (p > -LEAD + .1 && p < N) { const v = val(p), y = this.y(v), hot = v > READ; rect(g, x, y, 1, lo - y + 2, hot ? CORAL : '#5c2450'); rect(g, x, y, 1, 2, hot ? '#ffe0b8' : CORAL); } if (m >= 0 && m < N) { rect(g, x, c ? hi2 : lo2, 1, c ? lo2 - hi2 + 2 : 2, c ? '#1c6c80' : MINT); if (c) rect(g, x, hi2, 1, 2, MINT); } }
      // しきい値。これより上が1、下が0
      const mid = this.y(READ); for (let x = cx + 6; x < w; x += 5) rect(g, x, mid, 2, 1, '#fff4dc');
      for (let x = 0; x < w; x++) { const p = ((pos + Math.abs(x - cx) / W * (x < cx ? 1 : -1)) % 1 + 1) % 1; rect(g, x, p < .5 ? lane + 42 : lane + 37, 1, 1, '#ffd54a'); if (Math.abs(p - .5) < .5 / W) rect(g, x, lane + 37, 1, 6, '#ffffff'); }
      for (let n = Math.max(0, Math.floor(pos - 9)); n < Math.min(N, pos + 9); n++) { const d = (n + .5 - pos) * W, x1 = Math.round(cx - d), x2 = Math.round(cx + d), b = out(s, n), c = back(s, n), rd = s.log[n] !== undefined; if (x1 < cx - 8) tiny(g, b, x1 - 2, b ? hi + 7 : lo - 13, b ? '#fff4dc' : '#c08cac', 2); if (x2 > cx + 8) tiny(g, c, x2 - 2, c ? hi2 + 5 : lo2 - 11, c ? '#d8fff0' : '#5c9cac', 2); if (rd && x1 > cx) { const got = val(n + .5) > READ; if (!s.log[n]) { rect(g, x1 - 4, lo - 9, 9, 2, '#ff2c50'); rect(g, x1 - 1, lo - 13, 2, 9, '#ff2c50'); } if (got) put(g, bird(RED, .2, { up: this.t % 14 < 7 }), x1, this.y(val(n + .5)) + 1); } if (c) put(g, bird(TEAL, .2, { dir: -1, up: this.t % 14 < 7 }), x2, hi2 + 1); }
    }
    // 読む瞬間の線と、電圧に乗る小鳥
    const f = live ? Math.abs((pos % 1 + 1) % 1 - .5) : 1; rect(g, cx - 1, lane, 2, 76, f < .12 ? '#ffffff' : '#7c74b8'); if (f < .12) { g.globalAlpha = .4; rect(g, cx - 4, lane, 8, 76, '#ffffff'); g.globalAlpha = 1; }
    const y = this.y(live ? s.line : 0); if (s.hold) g.drawImage(light(GOLD, 22), cx - 22, y - 28); put(g, bird(HERO, .3, { up: s.hold, sing: s.hold }), cx, y + 2);
    if (!this.title) for (const [t, x, yy] of [['SO', 3, lane + 3], ['SI', w - 10, lane + 3], ['SI', 3, lane + 69], ['SO', w - 10, lane + 69], ['SC', 3, lane + 37]]) { rect(g, x - 1, yy - 1, 9, 7, INK); tiny(g, t, x, yy, t === 'SC' ? GOLD : '#c8c0f0'); }
    if (live && pos < 0 && !this.title) { const q = text(String(Math.ceil(-pos)), GOLD, INK); g.drawImage(q, cx - q.width, lane - 46, q.width * 2, q.height * 2); }
  }
  hud(g, s) {
    if (this.title) return; const { cx, gy } = this.L, cur = s.phase === 'run' ? at(s, clamp(Math.floor(s.pos), 0, s.list.length * 8 - 1)).k : -1, P = [L('種類', 'KIND'), L('レベル', 'LV'), L('声', 'SONG')].map((t, k) => ({ k, c: text(t, k === cur ? INK : s.done[k] ? INK : '#a49cd8') })), W = P.reduce((a, p) => a + p.c.width + 7, 0); let x = cx - W / 2 | 0; rect(g, x - 3, 3, W + 5, 24, INK);
    for (const p of P) { rect(g, x, 5, p.c.width + 5, 20, p.k === cur ? GOLD : s.done[p.k] ? MINT : '#2c2660'); g.drawImage(p.c, x + 3, 6); x += p.c.width + 7; }
    if (s.l.trades.length > 1) { const n = `${s.trade + 1}/${s.l.trades.length}`; rect(g, cx - 8, 27, 16, 8, INK); tiny(g, n, cx - 5, 28, CREAM); }
    for (const q of [0, 1]) this.name(g, (q ? s.b : s.a)[0], q);
    if (this.banner) { const b = this.banner, big = !this.tall, y = 40; if (b.k === 'wrong') { const [n1, n2] = b.list.includes(0) ? [nameOf(b.a, lang), L('が届いてしまった', 'arrived instead!')] : b.list.includes(1) ? [L(`レベル ${b.lv}`, `Level ${b.lv}`), L('になってしまった', 'arrived instead!')] : [L('ちがう声', 'The wrong song'), L('で鳴いてしまった', 'came through!')]; this.line(g, n1, y, '#ff8ca0'); this.line(g, n2, y + 18, CREAM); } else if (!this.fin) this.line(g, `${nameOf(b.a, lang)} → ← ${nameOf(b.b, lang)}`, y, GOLD); }
  }
  line(g, t, y, col) { const c = text(t, col, INK); g.drawImage(c, Math.round(this.L.cx - c.width / 2), y); }
  /** 鳥の名前。数が変わるたびに、名前も変わる */
  name(g, v, q) {
    const full = nameOf(v, lang), max = this.L.cx - (this.tall ? 4 : 62), y = this.tall ? 40 : 5; let rows = [full], c = text(full, CREAM, INK, lang === 'ja');
    if (c.width > max) { const parts = lang === 'ja' ? full.split(/(?=シロ|キ(?!ー)|モモ|アカ|アオ|ミドリ|チャ|クロ)/) : [full.split(' ').slice(0, -2).join(' '), full.split(' ').slice(-2).join(' ')]; rows = this.tall ? [parts.at(-1)] : [parts.slice(0, -1).join(''), parts.at(-1)]; }
    rows.forEach((r, i) => { c = text(r, CREAM, INK, lang === 'ja'); g.drawImage(c, q ? this.w - c.width - 4 : 4, y + i * 17); });
  }
  /** 祝いに飛んでくる鳥たち。主役のうしろを通る */
  flock(g) { for (const f of this.fx) if (f.k === 'bird') put(g, bird(f.v, .3, { dir: f.d, up: (this.t + f.w | 0) % 12 < 6 }), f.x, f.y + Math.sin(this.t / 9 + f.w) * 4); }
  sparks(g) {
    for (const f of this.fx) {
      if (f.k === 'dot') rect(g, f.x, f.y, f.life > 10 ? 2 : 1, f.life > 10 ? 2 : 1, f.c);
      else if (f.k === 'digit') { rect(g, f.x - 6, f.y - 2, 11, 14, INK); tiny(g, f.v, f.x - 3, f.y, f.ok ? GOLD : '#ff3c5c', 2); }
      else if (f.k === 'note') { const x = f.x + Math.sin(f.life / 7) * 3; rect(g, x - 1, f.y - 9, 4, 12, INK); rect(g, x - 5, f.y - 1, 7, 6, INK); rect(g, x, f.y - 8, 2, 10, f.c); rect(g, x - 4, f.y, 5, 4, f.c); rect(g, x + 2, f.y - 8, 3, 3, f.c); }
    }
  }
}
