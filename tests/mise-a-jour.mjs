// Vérifie le bandeau « Nouvelle version » : on change la version pendant que l'appli est ouverte.
import { chromium, devices } from 'playwright';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const R = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let version = '9.9.8';
const s = http.createServer((q, r) => {
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(R, p); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  let corps = fs.readFileSync(f);
  if (p.endsWith('version.js')) corps = `self.APP_VERSION = '${version}';`;
  if (p.endsWith('sw.js')) corps = String(corps).replace(/^\/\/ version .*/, '// version ' + version);
  const t = p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : p.endsWith('.woff2') ? 'font/woff2' : p.endsWith('.png') ? 'image/png' : p.endsWith('.svg') ? 'image/svg+xml' : 'text/html';
  r.writeHead(200, { 'Content-Type': t, 'Cache-Control': 'no-cache' }); r.end(corps);
});
await new Promise(r => s.listen(0, '127.0.0.1', r));
const b = await chromium.launch(), c = await b.newContext({ ...devices['iPhone 13'] }), p = await c.newPage();
await p.goto(`http://127.0.0.1:${s.address().port}/app/`);
await p.locator('#init').fill('GR'); await p.locator('[data-act=commencer]').tap();
await p.evaluate(() => navigator.serviceWorker.ready);
await p.locator('[data-act=nouveau]').tap(); await p.locator('path[data-zone=capot]').tap();
version = '9.9.9';
await p.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update());
await p.locator('.maj').waitFor({ timeout: 10000 });
await p.screenshot({ path: path.join(R, 'tests/captures/mise-a-jour.png') });
await p.locator('[data-act=maj]').tap();
await p.waitForLoadState('load'); await p.waitForTimeout(1500);
const v = await p.evaluate(() => self.APP_VERSION), n = await p.locator('.item').count();
console.log(v === '9.9.9' && n === 1 ? `OK : version ${v} chargée, devis conservé` : `ÉCHEC : version ${v}, ${n} devis`);
await b.close(); s.close();
