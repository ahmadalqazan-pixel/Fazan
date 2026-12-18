// node render.mjs [out.mp4] [fps] [dur] — steps window.render(t) frame by frame and pipes screenshots to ffmpeg.
// node render.mjs --still t out.jpg — one frame.
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import path from 'path';
const here = path.dirname(fileURLToPath(import.meta.url));
const a = process.argv.slice(2);
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
await p.goto('file://' + here + '/index.html');
await p.evaluate(() => document.fonts.ready);
await p.waitForTimeout(300);
if (a[0] === '--still') {
  await p.evaluate(t => render(t), +a[1]);
  await p.screenshot({ path: a[2], type: 'jpeg', quality: 92 });
} else {
  const out = a[0] || 'out/video.mp4', fps = +(a[1] || 30), dur = +(a[2] || 24), n = Math.round(fps * dur);
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', fps, '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-pix_fmt', 'yuv420p', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i < n; i++) {
    await p.evaluate(t => render(t), i / fps);
    const ok = ff.stdin.write(await p.screenshot({ type: 'jpeg', quality: 95 }));
    if (!ok) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end();
  await new Promise((r, j) => ff.on('close', c => c ? j(new Error('ffmpeg ' + c)) : r()));
  console.log(out, n, 'frames');
}
await b.close();
