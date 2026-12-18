// node render.mjs [out.mp4] [--stills t1,t2,...]  — steps window.draw(t) frame by frame and pipes JPEGs to ffmpeg.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'); // global install
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';
const args = process.argv.slice(2), si = args.indexOf('--stills'), TR = args.includes('--trailer');
const here = new URL('.', import.meta.url).pathname, FPS = 30, DUR = TR ? 8 : 27;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
await page.goto(pathToFileURL(here + 'index.html').href + (TR ? '?trailer=1&t=0' : '?t=0'));
await page.evaluate(() => window.ready);
const shot = async t => { await page.evaluate(t => window.draw(t), t); return page.locator('#c').screenshot({ type: 'jpeg', quality: 92 }); };
if (si >= 0) {
  for (const t of args[si + 1].split(',').map(Number)) { await page.evaluate(t => window.draw(t), t); await page.locator('#c').screenshot({ path: `${here}out/${TR ? 'tr_' : ''}still_${t}.png` }); }
} else {
  const out = args.find(a => a.endsWith('.mp4')) || here + 'out/video.mp4';
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'medium', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let f = 0; f < FPS * DUR; f++) { const buf = await shot(f / FPS); if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r)); }
  ff.stdin.end(); await new Promise(r => ff.on('close', r));
}
await browser.close();
