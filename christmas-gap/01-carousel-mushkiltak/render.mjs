// Renders each .slide to out/slide-N.png at 1080x1350. Usage: node render.mjs
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { mkdirSync } from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';

const dir = path.dirname(fileURLToPath(import.meta.url));
mkdirSync(path.join(dir, 'out'), { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 1400 }, deviceScaleFactor: 1 });
await page.goto('file://' + path.join(dir, 'index.html'));
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(500);
const missing = await page.$$eval('.ph', els => [...new Set(els.map(e => e.textContent))]);
const slides = await page.$$('.slide');
for (const [i, s] of slides.entries()) await s.screenshot({ path: path.join(dir, 'out', `slide-${i + 1}.png`) });
await browser.close();
console.log(`${slides.length} slides rendered`);
if (missing.length) console.log('DRAFT, missing packs:\n' + missing.join('\n'));
