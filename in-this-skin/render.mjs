// node render.mjs [--stills t1,t2,...] — renders frames with headless Chromium into out/video.mp4 (or out/still_T.jpg)
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { extname, join } from 'node:path';

const ROOT = new URL('.', import.meta.url).pathname;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.ttf': 'font/ttf' };
const srv = createServer((q, r) => {
  const f = join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream' }); r.end(readFileSync(f));
}).listen(0);
const url = `http://127.0.0.1:${srv.address().port}/index.html`;
const TL = JSON.parse(readFileSync(join(ROOT, 'timeline.json'), 'utf8'));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
async function page() {
  const p = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('pageerror', e => console.error('page error:', e.message));
  await p.goto(url); await p.waitForFunction(() => window.ready === true, null, { timeout: 60000 });
  return p;
}
const shot = (p, t) => p.evaluate(t => window.renderAt(t), t).then(() => p.screenshot({ type: 'jpeg', quality: 93 }));

const si = process.argv.indexOf('--stills');
if (si > 0) {
  const p = await page();
  for (const t of process.argv[si + 1].split(',').map(Number)) { const b = await shot(p, t); (await import('node:fs')).writeFileSync(join(ROOT, `out/still_${t}.jpg`), b); }
} else {
  const N = Math.ceil(TL.duration * TL.fps), WORKERS = 4, per = Math.ceil(N / WORKERS);
  await Promise.all([...Array(WORKERS)].map(async (_, w) => {
    const p = await page();
    const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(TL.fps), '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', join(ROOT, `out/part${w}.mp4`)], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let f = w * per; f < Math.min(N, (w + 1) * per); f++) {
      const b = await shot(p, f / TL.fps);
      if (!ff.stdin.write(b)) await new Promise(r => ff.stdin.once('drain', r));
      if (f % 48 === 0) console.log(`worker ${w}: frame ${f}/${N}`);
    }
    ff.stdin.end(); await new Promise(r => ff.on('close', r));
  }));
  const list = [...Array(WORKERS)].map((_, w) => `file 'part${w}.mp4'`).join('\n');
  (await import('node:fs')).writeFileSync(join(ROOT, 'out/parts.txt'), list);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', join(ROOT, 'out/parts.txt'), '-c', 'copy', join(ROOT, 'out/video.mp4')]);
  console.log('wrote out/video.mp4');
}
await browser.close(); srv.close();
