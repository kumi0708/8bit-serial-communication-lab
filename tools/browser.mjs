// 静的サーバと Chrome を立ち上げる。playwright-core は環境変数 PLAYWRIGHT か node_modules から探す
import { createServer } from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join, normalize } from 'node:path'; import { createRequire } from 'node:module';
const root = join(import.meta.dirname, '..', 'docs'), MIME = { '.html': 'text/html', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.gif': 'image/gif' };
export async function open(ctx = {}, path = '/?debug') {
  const srv = createServer(async (q, r) => { try { const p = normalize(new URL(q.url, 'http://x').pathname), f = p === '/' ? '/index.html' : p, b = await readFile(join(root, f)); r.writeHead(200, { 'content-type': MIME[extname(f)] ?? 'text/html' }); r.end(b); } catch { r.writeHead(404, { 'content-type': 'text/html' }); r.end('<p>404</p>'); } });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright-core'), browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, locale: 'ja-JP', ...ctx }), errors = [];
  page.on('console', m => m.type() === 'error' && errors.push(m.text())); page.on('pageerror', e => errors.push(e.stack));
  const base = `http://127.0.0.1:${srv.address().port}`, url = base + path;
  if (path.startsWith('/?')) { await page.goto(url); await page.waitForSelector('html[data-ready]', { timeout: 6000 }).catch(async () => { await browser.close(); srv.close(); throw new Error('起動できません: ' + errors.join('\n')); }); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(300); } else await page.goto(url);
  return { page, url, base, errors, close: async () => { await browser.close(); srv.close(); } };
}
