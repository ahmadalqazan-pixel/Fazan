"""Light music bed made in code (no samples, no licence issues). Usage: python3 music.py <seconds> <out.wav>
120 BPM, one chord per 2 s bar: soft pad + kalimba-like plucks + a quiet shaker, a soft 'pop' on every reveal."""
import sys, wave
import numpy as np

SR = 44100
dur = float(sys.argv[1]); out = sys.argv[2]
n = int(SR * dur); t = np.arange(n) / SR
mix = np.zeros(n)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
CHORDS = [[53, 57, 60, 64], [57, 60, 64, 67], [50, 53, 57, 60], [48, 52, 55, 60]]  # Fmaj7 Am7 Dm7 C

def add(sig, start):
    i = int(start * SR); j = min(n, i + len(sig))
    if i < n: mix[i:j] += sig[: j - i]

def pluck(m, length=0.9, amp=0.16):
    tt = np.arange(int(length * SR)) / SR
    f = hz(m)
    return amp * np.exp(-tt * 5) * (np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(2 * np.pi * 2 * f * tt) + 0.1 * np.sin(2 * np.pi * 3 * f * tt))

for bar in range(int(dur / 2) + 1):
    ch = CHORDS[bar % 4]; s = bar * 2.0
    tt = np.arange(int(2.2 * SR)) / SR
    env = np.minimum(1, tt / 0.4) * np.minimum(1, (2.2 - tt) / 0.5)
    add(sum(0.035 * np.sin(2 * np.pi * hz(m) * tt) for m in ch) * env, s)          # pad
    add(0.09 * np.sin(2 * np.pi * hz(ch[0] - 12) * tt) * env, s)                    # bass
    for k, m in enumerate([ch[0] + 12, ch[2] + 12, ch[1] + 12, ch[3] + 12]):         # arpeggio on beats
        add(pluck(m), s + k * 0.5)
    for k in range(8):                                                               # shaker on eighths
        nz = np.random.default_rng(bar * 8 + k).standard_normal(int(0.06 * SR))
        nz = np.diff(nz, prepend=0) * np.exp(-np.arange(len(nz)) / SR * 60)
        add(0.012 * nz * (1.6 if k % 2 else 1), s + k * 0.25)

for r in [2.5] + [6.5 + 4 * i for i in range(5)] + [26.5, 29]:                      # reveal pops
    add(pluck(84, 0.4, 0.22), r + 0.25)

# lift: music sits at 0.7 and swells on each product reveal, then rises and holds for the CTA (from 29 s)
lift = np.full(n, 0.7)
for r in [6.5 + 4 * i for i in range(5)]:
    lift += 0.3 * np.clip((t - r) / 0.15, 0, 1) * np.clip(1 - (t - r - 0.15) / 1.2, 0, 1)
lift = np.maximum(lift, 0.7 + 0.3 * np.clip((t - 29) / 0.4, 0, 1))
mix *= lift
mix *= np.minimum(1, t / 0.5) * np.minimum(1, (dur - t) / 1.5)                     # fade in / out
mix = mix / np.max(np.abs(mix)) * 0.7
pcm = (np.repeat(mix[:, None], 2, 1) * 32767).astype('<i2')
with wave.open(out, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
