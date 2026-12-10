"""Builds the reel's sound from events.json (written by render.mjs): beat, taps, pops, stamps, bells.
All synthesized here, no samples. Output: audio_raw.wav (loudness is set by ffmpeg in build.sh)."""
import json, numpy as np, wave, os

SR = 48000
DUR = 22.0
here = os.path.dirname(os.path.abspath(__file__))
ev = json.load(open(os.path.join(here, 'events.json')))
out = np.zeros(int(SR * DUR) + SR)
rng = np.random.default_rng(7)
T = lambda d: np.arange(int(SR * d)) / SR

def add(sig, t, gain=1.0):
    i = int(t * SR); out[i:i + len(sig)] += sig[:len(out) - i] * gain

def env(d, a=0.003, k=12.0):
    t = T(d); return np.minimum(t / a, 1) * np.exp(-t * k)

def kick():
    t = T(0.35); f = 45 + 110 * np.exp(-t * 30)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(0.35, 0.002, 9)

def hat():  # sleigh-bell-ish shaker: high noise burst, Christmas touch
    n = rng.standard_normal(int(SR * 0.09)); n = np.diff(n, prepend=0)  # tilt bright
    jingle = sum(np.sin(2 * np.pi * f * T(0.09)) for f in (5200, 6700, 8100)) * 0.15
    return (n * 0.5 + jingle) * env(0.09, 0.001, 45)

def tap():
    return np.sin(2 * np.pi * 1800 * T(0.03)) * env(0.03, 0.0005, 160) + rng.standard_normal(int(SR * 0.03)) * env(0.03, 0.0005, 200) * 0.3

def cut():  # whip tick on scene change
    n = rng.standard_normal(int(SR * 0.12)); t = T(0.12)
    return n * np.sin(np.pi * t / 0.12) ** 2 * 0.5

def pop():
    t = T(0.09); f = 380 + 900 * t / 0.09
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(0.09, 0.002, 30)

def cash():  # two quick high plucks
    s = np.zeros(int(SR * 0.3))
    for i, f in enumerate((1568, 2093)):
        p = np.sin(2 * np.pi * f * T(0.2)) * env(0.2, 0.001, 18); j = int(i * 0.07 * SR); s[j:j + len(p)] += p
    return s * 0.6

def stamp():
    t = T(0.3); thump = np.sin(2 * np.pi * (70 + 90 * np.exp(-t * 40)) * t) * env(0.3, 0.001, 14)
    return thump + rng.standard_normal(len(t)) * env(0.3, 0.001, 50) * 0.6

def bell():  # glockenspiel-like glint
    t = T(1.2); s = sum(a * np.sin(2 * np.pi * 1318.5 * m * t) * np.exp(-t * (3 + 4 * m)) for m, a in ((1, 1), (2.76, .4), (5.4, .2)))
    return s * env(1.2, 0.002, 0) * 0.5

def end():  # final C major chord, soft
    t = T(1.0); s = sum(np.sin(2 * np.pi * f * t) for f in (261.6, 329.6, 392.0, 523.3))
    return s * np.minimum(t / 0.01, 1) * np.exp(-t * 2.2) * 0.25

def bass_line():  # root on every bar, follows the scenes: C - F - G - C pattern
    roots = [65.4, 87.3, 98.0, 65.4]
    s = np.zeros_like(out); bar = 4 * 60 / 128
    for b in range(int(DUR / bar)):
        f = roots[b % 4]; t = T(bar)
        tone = (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)) * np.exp(-t * 1.6)
        i = int(b * bar * SR); s[i:i + len(t)] += tone * 0.2
    return s

LIB = dict(kick=(kick, .45), hat=(hat, .3), tap=(tap, .5), cut=(cut, .35), pop=(pop, .5), cash=(cash, .45),
           stamp=(stamp, .5), bell=(bell, .45), end=(end, 1.0), swish=(cut, .45), whoosh=(lambda: cut()[::-1], .5))
out += bass_line()
for e in ev:
    fn, g = LIB[e['k']]; add(fn(), e['t'], g)
out = out[:int(SR * DUR)]
fade = int(SR * 0.4); out[-fade:] *= np.linspace(1, 0, fade)
out /= np.max(np.abs(out)) * 1.05
pcm = (out * 32767).astype(np.int16)
with wave.open(os.path.join(here, 'audio_raw.wav'), 'w') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print('audio_raw.wav', len(pcm) / SR, 's,', len(ev), 'events')
