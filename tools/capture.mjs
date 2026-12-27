// README 用の画像とGIFを書き出す（playwright-core と Chrome、GIFの組み立てに Pillow を使う）
// 引数 pages / stills / trade / events / finale / lab / mobile で分けて実行できる。省略するとすべて
import { mkdtempSync, writeFileSync } from 'node:fs'; import { execFileSync } from 'node:child_process'; import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { open } from './browser.mjs';
const out = join(import.meta.dirname, '..', 'docs', 'images'), file = n => join(out, n), raw = b => Buffer.from(b.split(',')[1], 'base64'), want = n => !process.argv[2] || process.argv.slice(2).includes(n), o = await open(), p = o.page;
const gif = (name, frames, ms, scale = 2, colors = 96) => {
  const d = mkdtempSync(join(tmpdir(), 'tori-')); frames.forEach((f, i) => writeFileSync(join(d, String(i).padStart(4, '0') + '.png'), raw(f)));
  execFileSync('python3', ['-c', `
import sys,glob
from PIL import Image
d,out,ms,k,n=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]),int(sys.argv[5])
f=[Image.open(x).convert('RGB') for x in sorted(glob.glob(d+'/*.png'))]
s=Image.new('RGB',(f[0].width,f[0].height*8))
for i in range(8): s.paste(f[i*(len(f)-1)//7],(0,i*f[0].height))
p=s.quantize(n,dither=0); f=[x.quantize(palette=p,dither=0).resize((x.width*k,x.height*k),0) for x in f]
f[0].save(out,save_all=True,append_images=f[1:],duration=[ms]*(len(f)-1)+[1400],loop=0,optimize=False,disposal=1)`, d, file(name), ms, scale, colors]);
};
const ready = async (lang = 'ja') => {
  await p.goto(`${o.url}&lang=${lang}`); await p.waitForSelector('html[data-ready]');
  await p.evaluate(() => {
    const d = tori; d.hold = true; document.querySelector('#title').hidden = true;
    window.until = (i, f, inp = d.bot) => { d.begin(i); let k = 0; while (!f(d.s) && k++ < 9000) d.tick(inp(d.s)); for (let q = 0; q < 6; q++) d.draw(); d.hint(); };
    window.film = (n, every, inp = d.bot) => { const c = document.querySelector('#screen'), r = []; for (let k = 0; k < n; k++) { d.tick(inp(d.s)); d.draw(); if (k % every === 0) r.push(c.toDataURL()); } return r; };
    window.big = (k = 3) => { const s = document.querySelector('#screen'), c = document.createElement('canvas'); c.width = s.width * k; c.height = s.height * k; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(s, 0, 0, c.width, c.height); return c.toDataURL(); };
    window.F = s => new Function('s', 'return ' + s);
  });
};
const at = (i, f) => p.evaluate(([i, f]) => until(i, F(f)), [i, f]), save = async (n, f = () => big()) => writeFileSync(file(n), raw(await p.evaluate(f)));

if (want('pages')) for (const l of ['ja', 'en']) {
  const e = l === 'ja' ? '' : '-en'; await p.goto(`${o.url}&lang=${l}`); await p.waitForSelector('html[data-ready]'); await p.evaluate(() => { tori.hold = true; let k = 0; while (!(tori.s.trade === 0 && tori.s.phase === 'run' && tori.s.pos > 7.85) && k++ < 2000) tori.tick(); for (let q = 0; q < 6; q++) tori.draw(); }); await p.screenshot({ path: file(`hero${e}.png`) });
  await ready(l); await at(0, "s.phase==='clear'&&s.since>262"); await p.waitForTimeout(500); await p.screenshot({ path: file(`clear${e}.png`) });
}
if (want('stills')) {
  await ready(); await at(0, 's.trade===1&&s.pos>6.7'); await save('stage1.png', () => big(2)); await at(1, 's.trade===1&&s.pos>18.4'); await save('stage2.png', () => big(2)); await at(2, 's.trade===1&&s.pos>18.8'); await save('stage3.png', () => big(2));
  await save('layers.png', () => { until(0, s => s.trade === 1 && s.pos > 5.7); const s = document.querySelector('#screen'), w = s.width, h = s.height, c = document.createElement('canvas'); c.width = w * 4 + 8; c.height = h * 4 + 8; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.fillStyle = '#fff4dc'; g.fillRect(0, 0, c.width, c.height); [0, 1, 2].forEach((layer, i) => { tori.view.fx = []; tori.draw({ layer }); g.drawImage(s, i % 2 * (w * 2 + 8), (i >> 1) * (h * 2 + 8), w * 2, h * 2); }); tori.view.sky = 1; tori.draw(); g.drawImage(s, w * 2 + 8, h * 2 + 8, w * 2, h * 2); return c.toDataURL(); });
  // 8クロックのあいだに現れる、9組の鳥と数
  const art = (n, f) => save(n, f);
  await art('eight-clocks.png', async () => { const { bird, put } = await import('/js/birds.mjs'), { canvas, tiny, rect } = await import('/js/pix.mjs'), { exchange, bitAt } = await import('/js/link.mjs'); const st = exchange(178, 108), CW = 66, [c, g] = canvas(CW * 9 + 6, 208); g.fillStyle = '#ffd9a8'; g.fillRect(0, 0, c.width, 104); g.fillStyle = '#20286c'; g.fillRect(0, 104, c.width, 104); st.forEach((v, i) => { const x = 3 + i * CW; for (const q of [0, 1]) { const y = q * 104; put(g, bird(v[q], .5, { dir: q ? -1 : 1 }), x + 32, y + 74); for (let b = 0; b < 8; b++) { const mine = b < 8 - i, coral = mine !== !!q, on = bitAt(v[q], b); rect(g, x + 1 + b * 8, y + 79, 7, 9, on ? coral ? '#ff6a4d' : '#4fe0c0' : coral ? '#4c2044' : '#183c5c'); tiny(g, on, x + 3 + b * 8, y + 81, on ? '#1a1440' : '#8c80b8'); } tiny(g, v[q], x + 27, y + 93, q ? '#ffd54a' : '#1a1440', 1); } if (i) { rect(g, x - 1, 0, 1, 208, '#1a144060'); } }); const [k, h] = canvas(c.width * 2, c.height * 2); h.drawImage(c, 0, 0, k.width, k.height); return k.toDataURL(); });
  await art('all-birds.png', async () => { const { bird, put } = await import('/js/birds.mjs'), { canvas, rect } = await import('/js/pix.mjs'); const [c, g] = canvas(32 * 34, 8 * 41); for (let v = 0; v < 256; v++) { const x = v % 32 * 34, y = (v >> 5) * 41; rect(g, x, y, 34, 41, (v + (v >> 5)) & 1 ? '#fff4dc' : '#dff0dc'); put(g, bird(v, .25), x + 16, y + 38); } return c.toDataURL(); });
  await art('one-bit.png', async () => { const { bird, put } = await import('/js/birds.mjs'), { canvas, tiny, rect } = await import('/js/pix.mjs'), { sizeOf } = await import('/js/genome.mjs'), { bitAt } = await import('/js/link.mjs'); const [c, g] = canvas(944, 200); g.fillStyle = '#7dd6ee'; g.fillRect(0, 0, 944, 200); rect(g, 0, 170, 944, 30, '#1a1440'); let x = 48; [56, 56 ^ 1, 56 ^ 2, 56 ^ 4, 56 ^ 8, 56 ^ 16, 56 ^ 32, 56 ^ 64, 56 ^ 128].forEach((v, i) => { const k = sizeOf(v), w = 30 * k + 21; if (i) x += w; put(g, bird(132, k), x, 170); for (let b = 0; b < 8; b++) { const on = bitAt(v, b), hot = i && b === 8 - i; rect(g, x - 28 + b * 7, 174, 6, 9, hot ? '#ff3c5c' : on ? '#4fe0c0' : '#2c3c70'); tiny(g, on, x - 27 + b * 7, 176, hot || !on ? '#ffffff' : '#1a1440'); } tiny(g, v, x - 11, 186, '#ffd54a', 2); x += w; }); const [k, h] = canvas(1888, 400); h.drawImage(c, 0, 0, 1888, 400); return k.toDataURL(); });
}
if (want('trade')) { await ready(); await at(0, 's.trade===1&&s.pos>-.6'); gif('trade.gif', await p.evaluate(() => film(345, 4)), 66, 2, 112); }
if (want('events')) {
  await ready(); await at(1, 's.trade===1&&s.pos>8.2'); gif('lag.gif', await p.evaluate(() => film(250, 4)), 66, 2, 96);
  await ready(); await at(2, 's.trade===1&&s.pos>1.2'); gif('storm.gif', await p.evaluate(() => film(210, 4)), 66, 2, 96);
  await ready(); await p.evaluate(() => { window.slip = s => s.trade === 1 && !s.tries && s.pos > 7.7 && s.pos < 8.72 ? true : tori.bot(s); until(0, s => s.trade === 1 && s.pos > 7.4, slip); }); gif('wrong.gif', await p.evaluate(() => [...film(330, 5, slip), ...(() => { let k = 0; while (tori.s.phase === 'run' && k++ < 900) tori.tick(slip(tori.s)); return film(110, 5, slip); })()]), 66, 2, 96);
}
if (want('finale')) { await ready(); await at(0, 's.trade===1&&s.pos>22.4'); gif('finale.gif', await p.evaluate(() => film(330, 5)), 80, 2, 112); }
if (want('lab')) {
  await p.goto(o.url + '#/lab'); await p.reload(); await p.waitForSelector('html[data-ready]'); const grab = q => p.evaluate(q => new Promise(k => requestAnimationFrame(() => k(document.querySelector(q).toDataURL()))), q), wait = ms => p.waitForTimeout(ms), see = q => p.evaluate(q => document.querySelector(q).scrollIntoView({ block: 'center' }), q);
  let r = []; for (const [k, n] of [[null, 40], ['cross', 40]]) { await p.evaluate(k => k ? document.querySelector(`[data-w=${k}]`).click() : tori.lab.run(), k); for (let i = 0; i < n; i++) { r.push(await grab('#c1')); await wait(45); } } gif('lab-wires.gif', r, 80, 2, 80);
  await see('#c2'); await wait(200); for (const [v, n] of [[0, 'near'], [4.65, 'far']]) { await p.evaluate(v => tori.lab.set('log', v), v); await wait(300); writeFileSync(file(`lab-${n}.png`), raw(await grab('#c2'))); }
  await see('#c3'); await wait(200); for (const [n, c] of [['open', { at: .72, noise: 1.2, tau: .16 }], ['edge', { at: .06, noise: 1.2, tau: .16 }], ['closed', { at: .72, noise: 3, tau: .5 }]]) { await p.evaluate(c => { for (const k in c) tori.lab.set(k, c[k]); }, c); await wait(200); writeFileSync(file(`eye-${n}.png`), raw(await grab('#c3'))); }
  for (const l of ['ja', 'en']) { await p.goto(`${o.url}&lang=${l}#/birds`); await p.reload(); await p.waitForSelector('html[data-ready]'); await p.evaluate(() => { tori.store.all(); tori.dex.set(178, 108); }); await wait(200); await p.screenshot({ path: file(`dex${l === 'ja' ? '' : '-en'}.png`) }); }
}
if (want('mobile')) {
  const q = await open({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }), m = q.page, shots = [await m.screenshot()];
  for (const [i, f] of [[1, 's.trade===1&&s.pos>5.6'], [2, "s.phase==='clear'&&s.since>262"]]) { await m.evaluate(([i, f]) => { const g = new Function('s', 'return ' + f); tori.hold = true; tori.begin(i); while (!g(tori.s)) tori.tick(tori.bot(tori.s)); tori.draw(); tori.hint(); }, [i, f]); await m.waitForTimeout(450); shots.push(await m.screenshot()); } await q.close();
  const d = mkdtempSync(join(tmpdir(), 'tori-')); shots.forEach((b, i) => writeFileSync(join(d, i + '.png'), b)); execFileSync('python3', ['-c', `
import sys
from PIL import Image
f=[Image.open(sys.argv[1]+'/%d.png'%i).convert('RGB') for i in range(3)]
s=Image.new('RGB',(780*3+40,1688),(255,255,255))
for i,x in enumerate(f): s.paste(x,(i*800,0))
s.resize((1190,844),1).save(sys.argv[2],optimize=True)`, d, file('mobile.png')]);
}
if (o.errors.length) { console.log(o.errors.slice(0, 3)); process.exitCode = 1; } await o.close();
