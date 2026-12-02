// Render index.html to MP4. Usage: node render.mjs [brand|pharmacy] [--still t]
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'); // global install, ESM import can't resolve it
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

const here = path.dirname(fileURLToPath(import.meta.url));
const v = process.argv[2] === 'pharmacy' ? 'pharmacy' : 'brand';
const stillAt = process.argv.indexOf('--still');
const FPS = 30;
fs.mkdirSync(path.join(here, 'out'), { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
await page.goto(`file://${here}/index.html?v=${v}`);
await page.evaluate(() => document.fonts.ready);
await page.waitForFunction(() => [...document.images].every(i => i.complete));

if (stillAt > 0) {
  for (const t of process.argv.slice(stillAt + 1).map(Number)) {
    await page.evaluate(t => window.seek(t), t);
    await page.screenshot({ path: path.join(here, 'out', `still_${v}_${t}.png`) });
  }
  await browser.close(); process.exit(0);
}

const dur = await page.evaluate(() => window.DUR);
const wav = path.join(here, 'out', `music_${v}.wav`);
execFileSync('python3', [path.join(here, 'music.py'), String(dur), wav]);
const out = path.join(here, `dermavia-creams-${v}.mp4`);
const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-', '-i', wav,
  '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'medium', '-c:a', 'aac', '-b:a', '192k',
  '-shortest', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
for (let f = 0; f < Math.round(dur * FPS); f++) {
  await page.evaluate(t => window.seek(t), f / FPS);
  const buf = await page.screenshot({ type: 'jpeg', quality: 92 });
  if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
}
ff.stdin.end();
await new Promise((r, j) => ff.on('close', c => (c ? j(new Error('ffmpeg ' + c)) : r())));
await browser.close();
console.log('wrote', out);
