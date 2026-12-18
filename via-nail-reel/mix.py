"""Sound for Via Nail (24 s): no voice. earshot's warm e-piano bed + kick/hat on its grid + one SFX per scene cue.
python3 mix.py  -> out/mix.wav"""
import os, numpy as np, soundfile as sf
H = os.path.dirname(os.path.abspath(__file__)); S = os.path.join(H, 'sfx'); SR = 48000; DUR = 24.0; N = int(DUR * SR)

def load(n):
    x, sr = sf.read(os.path.join(S, n + '.wav'), always_2d=True)
    if sr != SR: x = np.stack([np.interp(np.arange(int(len(x) * SR / sr)) * sr / SR, np.arange(len(x)), c) for c in x.T], 1)
    return x[:, :2] if x.shape[1] > 1 else np.repeat(x, 2, 1)

mix = np.zeros((N, 2))
def put(x, t, db):
    i = int(t * SR); x = x[:N - i] * 10 ** (db / 20); mix[i:i + len(x)] += x

bed = load('bed'); beat = len(bed) / SR / 32          # bed is 8 bars of 4/4: one beat
put(bed[:N], 0, -6)
kick, hat = load('kick'), load('hat')
for b in range(int(DUR / beat)):
    t = b * beat
    if t < 0.4: continue                               # hook's snap gets the first moment alone
    put(kick, t, -4 if b % 2 == 0 else -9)
    put(hat, t + beat / 2, -14)

cues = [('snap', 0.05, -2), ('snap', 1.0, -6),          # flake lifts from frame 0
        ('swipe', 2.85, -6), ('swipe', 4.85, -6), ('swipe', 6.85, -6),   # three cards
        ('pop', 9.0, -2), ('ding', 9.6, -10), ('ding', 11.4, -10), ('ding', 13.2, -10),  # product + oils
        ('click', 15.2, -4), ('click', 16.7, -4), ('click', 18.2, -4),   # steps 1-2-3
        ('swipe', 19.85, -8), ('pop', 20.3, 0), ('ding', 20.5, -12)]      # send button
for n, t, db in cues: put(load(n), t, db)

fade = int(0.6 * SR); mix[-fade:] *= np.linspace(1, 0, fade)[:, None]
mix /= max(1e-9, np.abs(mix).max()) / 0.9
sf.write(os.path.join(H, 'out/mix.wav'), mix, SR, subtype='PCM_24')
print('out/mix.wav', f'beat {beat:.3f}s')
