// node render.mjs            -> all frames to frames/, events.json
// node render.mjs 0 4.5 7    -> stills at those seconds to stills/
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { mkdirSync, writeFileSync, rmSync } from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';
const dir = path.dirname(fileURLToPath(import.meta.url));
const stills = process.argv.slice(2).map(Number);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
await page.goto('file://' + path.join(dir, 'index.html'));
await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map(i => i.decode().catch(() => { throw new Error('image failed: ' + i.src); }))); });
const { DUR, FPS, EVENTS } = await page.evaluate(() => ({ DUR: window.DUR, FPS: window.FPS, EVENTS: window.EVENTS }));
if (stills.length) {
  mkdirSync(path.join(dir, 'stills'), { recursive: true });
  for (const t of stills) { await page.evaluate(t => render(t), t); await page.screenshot({ path: path.join(dir, 'stills', `t${t.toFixed(1)}.png`) }); }
} else {
  rmSync(path.join(dir, 'frames'), { recursive: true, force: true });
  mkdirSync(path.join(dir, 'frames'), { recursive: true });
  writeFileSync(path.join(dir, 'events.json'), JSON.stringify(EVENTS));
  for (let f = 0; f < DUR * FPS; f++) {
    await page.evaluate(t => render(t), f / FPS);
    await page.screenshot({ path: path.join(dir, 'frames', String(f).padStart(4, '0') + '.jpg'), type: 'jpeg', quality: 94 });
  }
  console.log(DUR * FPS + ' frames');
}
await browser.close();
