// words.json (per-clip word times) + audio/NN.wav → timeline.json (shots, words, cues, VO offsets)
import { readFileSync, writeFileSync } from 'node:fs';

const words = JSON.parse(readFileSync('words.json', 'utf8'));
const LEAD = 0.2, TAIL = 0.45, HOLD = 2.4;
let cur = 0; const shots = [], W = [], vo = [];
for (let i = 1; i <= 11; i++) {
  const k = String(i).padStart(2, '0'), ws = words[k];
  const start = cur, at = start + LEAD;
  vo.push({ file: `audio/${k}.flac`, at: +at.toFixed(3) });
  for (const [a, b, w] of ws) W.push({ t0: +(at + a).toFixed(3), t1: +(at + b).toFixed(3), w: w.replace(/[.,]$/, '').replace(/\.$/, ''), shot: i });
  cur = at + ws.at(-1)[1] + TAIL + (i === 11 ? HOLD : 0);
  shots.push({ id: i, start: +start.toFixed(3), end: +cur.toFixed(3) });
}
const find = (shot, re) => W.find(w => w.shot === shot && re.test(w.w)).t0;
const TL = { fps: 24, duration: +cur.toFixed(3), shots, words: W, vo,
  heard: find(5, /heard/i), squeeze1: find(5, /squeeze/i), card: shots[10].start };
writeFileSync('timeline.json', JSON.stringify(TL, null, 1));
console.log('duration', TL.duration, 'shots', shots.map(s => `${s.id}:${s.start}-${s.end}`).join(' '));
