"""Sound for «Via-TAR · القشرة مو وسخ» (28 s): no voice. A light electronic beat (all synthesised here, no samples)
+ sound effects driven by events.json.

120 bpm, bar = 2 s, A minor (Am F C G).
  0–3       hook: impact on frame 0, filtered groove (kick + hats), pad
  3–12.6    full groove: kick, clap on 2 and 4, off-beat hats, sub bass, plucked chords
  12.6–13.0 drop out + riser
  13.0      reveal: impact, groove opens up (brighter plucks)
  24.4–28   end card: groove thins out, last chord rings to 28
Run:  <LIB>/.venv/bin/python mix.py   (build.sh does)
"""
import json, os, sys
import numpy as np, soundfile as sf
LIB = os.environ.get('LIB') or '/root/lemo-opuscar'
sys.path.insert(0, LIB)
from core.audio.sfx import SR, lp, hp, bp, add, compress, limit, click, clack, whoosh, pop, ding, thump

HERE = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(os.path.join(HERE, 'events.json')))
DUR = float(D['dur']); EV = D['ev']; N = int(round(DUR * SR))
tt = np.arange(N) / SR
rng = np.random.default_rng(3)
BEAT = 0.5; BAR = 2.0
mtof = lambda m: 440 * 2 ** ((m - 69) / 12)
ts = lambda d: np.arange(int(d * SR)) / SR


def kick(v=1.0):
    t = ts(0.35); f = 45 + 110 * np.exp(-t / 0.035)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.12) * v

def hat(v=1.0, d=0.045):
    return hp(rng.standard_normal(int(0.12 * SR)), 7000) * np.exp(-ts(0.12) / d) * v

def clap(v=1.0):
    x = bp(rng.standard_normal(int(0.25 * SR)), 900, 3500); e = np.exp(-ts(0.25) / 0.07)
    for k in (0.0, 0.011, 0.022): e += np.exp(-np.clip(ts(0.25) - k, 0, None) / 0.006) * (ts(0.25) >= k) * 0.8
    return x * e * v * 0.5

def sub(m, d, v=1.0):
    t = ts(d); e = np.minimum(1, t / 0.01) * np.minimum(1, (d - t) / 0.05)
    return np.sin(2 * np.pi * mtof(m) * t) * e * v

def pluck(m, d=0.4, v=1.0, bright=1.0):
    t = ts(d); f = mtof(m); x = np.zeros_like(t)
    for h in range(1, 12):
        if f * h > 12000: break
        x += np.sin(2 * np.pi * f * h * t) / h * np.exp(-t * (6 + h * 4 / bright))
    return x * np.minimum(1, t / 0.003) * v * 0.5

def pad(ms, d, v=1.0):
    t = ts(d); x = np.zeros_like(t)
    for m in ms:
        for det in (-0.08, 0.08):
            ph = 2 * np.pi * mtof(m + det) * t; x += ((ph / np.pi) % 2 - 1)
    x = lp(x, 900, 2); e = np.minimum(1, t / 0.4) * np.minimum(1, (d - t) / 0.4)
    return x * e * v * 0.05

CH = [([57, 60, 64], 45), ([53, 57, 60], 41), ([48, 52, 55], 36), ([55, 59, 62], 43)]   # Am F C G
mus = np.zeros((N, 2))
QUIET = (12.6, 13.0)
for b in range(int(np.ceil(DUR / BAR))):
    t0 = b * BAR; vo, root = CH[b % 4]
    if t0 < 24.4: add(mus, pad(vo, BAR + 0.3, 0.8 if t0 >= 13 else 0.6), t0, 1.0, 0)
    for k in range(4):
        t = t0 + k * BEAT
        if t >= DUR - 0.6 or QUIET[0] <= t < QUIET[1]: continue
        end = t >= 24.4
        if not end or k in (0, 2): add(mus, kick(0.9 if t >= 3 else 0.7), t, 1.0, 0)
        if t >= 3 and k in (1, 3) and not end: add(mus, clap(0.8), t, 1.0, 0.05)
        th = t + BEAT / 2
        if not (QUIET[0] <= th < QUIET[1]) and th < DUR - 0.6:
            add(mus, hat(0.35 if t >= 3 else 0.22), th, 1.0, 0.3)
        if t >= 3 and not end:
            add(mus, sub(root, BEAT * 0.9, 0.55), t, 1.0, 0)
            for j, m in enumerate(vo):          # plucked chord on the off-beat
                add(mus, pluck(m + 12, 0.35, 0.22, 1.6 if t >= 13 else 1.0), th + j * 0.008, 1.0, -0.2 + j * 0.2)
# hook (0–3): filter the groove down so the reveal later feels bigger
m0 = tt < 3.0
for c in (0, 1): mus[m0, c] = lp(mus[:, c], 1800)[m0]
# last chord rings out on the end card
for j, m in enumerate([57, 60, 64, 69]): add(mus, pluck(m, 3.0, 0.3, 0.8), 25.2 + j * 0.02, 1.0, -0.2 + j * 0.13)
add(mus, pad([57, 60, 64], 3.6, 0.7), 24.4, 1.0, 0)
mus *= np.clip((DUR - tt) / 0.8, 0, 1)[:, None]
mus *= (1 - 0.9 * np.clip(np.minimum((tt - 12.55) / 0.05, (13.0 - tt) / 0.02), 0, 1))[:, None]   # the drop before the reveal

# ---------------- sound effects ----------------
fx = np.zeros((N, 2))
for e in EV:
    t, ty = e['t'], e['type']
    if ty == 'whoosh': add(fx, whoosh(e.get('d', 0.35), 0.8), max(0, t), 0.5, 0)
    elif ty == 'tick': add(fx, click(1.4, 0.8), t, 0.35, 0)
    elif ty == 'stamp': add(fx, thump(1.0, 60), t, 0.8, 0); add(fx, clack(0.8, 1.0), t, 0.4, 0)
    elif ty == 'pop': add(fx, pop(0.9), t, 0.35, 0.1)
    elif ty == 'swipe': add(fx, hp(whoosh(0.22, 1.0), 1200), t, 0.45, 0.3)
    elif ty == 'ding': add(fx, ding(0.8), t, 0.25 + 0.03 * e.get('i', 0), -0.3 + 0.2 * e.get('i', 0))
    elif ty == 'click': add(fx, click(1.1, 0.7), t, 0.3, -0.2)
    elif ty == 'reveal':
        add(fx, thump(1.0, 50), t, 0.9, 0); add(fx, ding(1.0), t + 0.05, 0.3, 0)
    elif ty == 'riser':
        d = e['d']; n = int(d * SR); x = rng.standard_normal(n); out = np.zeros(n)
        for k in range(8):   # stepped band sweep upward
            a, b = k * n // 8, (k + 1) * n // 8; lo = 400 * 2 ** (k / 2)
            out[a:b] = bp(x, lo, lo * 2.5)[a:b]
        add(fx, out * np.linspace(0.1, 1, n) * 0.5, t, 1.0, 0)
    elif ty == 'foam':       # soft bubbly lather under the massage
        for k in range(60):
            tk = t + rng.uniform(0, e['d']); g = bp(rng.standard_normal(int(0.02 * SR)), 1500, 5000) * np.exp(-ts(0.02) / 0.004)
            add(fx, g * rng.uniform(0.05, 0.15), tk, 1.0, rng.uniform(-0.5, 0.5))
# frame 0 impact
add(fx, thump(1.0, 55), 0.0, 0.8, 0)

rms = lambda x: np.sqrt(np.mean(x ** 2) + 1e-12)
mus *= 0.4 / (np.abs(mus).max() + 1e-9)
fx *= 0.6 / (np.abs(fx).max() + 1e-9)
mix = mus + fx
mix = np.stack([compress(mix[:, c], thr=0.35, ratio=2.5) for c in (0, 1)], 1)
mix = np.stack([limit(mix[:, c]) for c in (0, 1)], 1)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix.astype(np.float32), SR)
q = (tt >= 12.65) & (tt < 12.95)
print('mix', mix.shape, 'peak', round(float(np.abs(mix).max()), 3), '| music rms', round(rms(mus), 3), 'fx rms', round(rms(fx), 3),
      '| drop 12.65–12.95 music dB', round(20 * np.log10(rms(mus[q])), 1))
