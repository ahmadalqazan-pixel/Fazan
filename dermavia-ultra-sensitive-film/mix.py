"""Score + foley for «جدار بشرتك», all synthesized (no samples, no voice).
usage: mix.py <events.json> <out.wav>
Score: 112 bpm, C major toy band (glockenspiel, pizzicato, toy piano, claps, a soft brass swell);
A minor ostinato for the break; dead silence before the rebuild; a glock note answers every snapped piece."""
import json, os, sys
import numpy as np
import soundfile as sf
sys.path.insert(0, os.path.join(os.environ['LIB'], 'core/audio'))
from sfx import SR, t_, env_exp, bp, lp, hp, noise, norm, brown, click, clack, crash, whoosh, thump, ding, pop, add, limit

ev_path, out = sys.argv[1], sys.argv[2]
E = json.load(open(ev_path)); DUR = E['dur']; EV = E['ev']
BEAT = 60 / 112; b = lambda n: n * BEAT
T = dict(brushIn=b(12), impact=b(13), pour=b(18), silence=b(22), music2=b(24), reveal=b(39), cta=b(46))
snaps = [b(25) + i * 1.5 * BEAT for i in range(7)]
rng = np.random.default_rng(3)
mid = lambda m: 440 * 2 ** ((m - 69) / 12)

# —— instruments ——
def glock(m, v=1.0, d=1.4):
    f = mid(m); tt = t_(d)
    x = sum(a * np.sin(2 * np.pi * f * r * tt) * env_exp(d, tau) for r, a, tau in [(1, 1, .7), (2.76, .35, .18), (5.4, .15, .07), (8.93, .06, .03)])
    x[:200] *= np.linspace(0, 1, 200); return x * v * .5

def pizz(m, v=1.0, d=.45):
    f = mid(m); tt = t_(d); saw = 2 * ((tt * f) % 1) - 1
    x = lp(saw, f * 4) * env_exp(d, .11) + np.sin(2 * np.pi * f * tt) * env_exp(d, .16) * .6
    x[:96] *= np.linspace(0, 1, 96); return x * v * .55

def toypiano(m, v=1.0, d=1.0):
    f = mid(m); tt = t_(d)
    x = np.sin(2 * np.pi * f * tt) * env_exp(d, .45) + .5 * np.sin(2 * np.pi * f * 3.01 * tt) * env_exp(d, .12) + .25 * np.sin(2 * np.pi * f * 4.17 * tt) * env_exp(d, .05)
    x[:120] *= np.linspace(0, 1, 120); return x * v * .35

def clap(v=1.0):
    d = .16; x = np.zeros(int(d * SR))
    for k, o in enumerate([0, .011, .023]):
        s = int(o * SR); n = bp(noise(.12), 900, 3500) * env_exp(.12, .012 if k < 2 else .04); x[s:s + len(n)] += n[:len(x) - s]
    return norm(x) * v * .35

def brass(ms, d, v=1.0):
    tt = t_(d); x = np.zeros(len(tt))
    for m in ms:
        for det in (-.004, .004):
            f = mid(m) * (1 + det); x += 2 * ((tt * f) % 1) - 1
    cut = 400 + 2200 * np.minimum(1, tt / .9)
    y = np.zeros_like(x)   # block-wise sweeping low-pass
    for i in range(0, len(x), 2400):
        y[i:i + 2400] = lp(x[max(0, i - 4800):i + 2400], cut[i])[-len(x[i:i + 2400]):]
    e = np.minimum(1, tt / .7) * np.minimum(1, (d - tt) / .8)
    return norm(y) * e * v * .3

def drip(v=1.0):
    d = .25; tt = t_(d); f = 1500 - 900 * np.minimum(1, tt / .05)
    return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(d, .04)) * v

def scrape(v=1.0):
    d = .5; tt = t_(d); return norm(bp(noise(d), 2000, 7000) * np.sin(np.pi * tt / d) ** .5 * env_exp(d, .25)) * v

def slide(d=.6, v=1.0):
    tt = t_(d); return norm(bp(noise(d), 300, 1800) * np.sin(np.pi * tt / d)) * v * .7

def rattle(d=2.0, v=1.0):
    x = np.zeros(int((d + .2) * SR))
    for k in range(int(d * 28)):
        s = int(rng.random() * d * SR); c = clack(1.2 + rng.random() * .6, .2 + rng.random() * .5); x[s:s + len(c)] += c[:len(x) - s]
    return norm(x) * v

# —— score ——
mus = np.zeros((int((DUR + 2) * SR), 2))
CH = [[48, 52, 55], [45, 48, 52], [41, 45, 48], [43, 47, 50]]          # C, Am, F, G
MEL = [76, 79, 81, 79, 76, 74, 72, 74]                                   # glock motif, eighths
def bars(t0, t1, fn):
    n = 0
    while t0 + n * 4 * BEAT < t1 - 1e-6: fn(t0 + n * 4 * BEAT, n); n += 1

def happy(t0, t1, lvl=1.0, mel=True):
    def bar(s, n):
        c = CH[n % 4]
        for k in range(4):
            if s + b(k) >= t1: break
            add(mus, pizz(c[0] if k % 2 == 0 else c[2] - 12, .9 * lvl), s + b(k), 1, -.2)
            if k in (1, 3): add(mus, clap(lvl), s + b(k), 1, .15)
        if mel:
            for k, m in enumerate(MEL if n % 2 == 0 else MEL[::-1]):
                if s + b(k / 2) < t1 and k % (1 if n % 2 else 2) == 0: add(mus, glock(m - (0 if c[0] == 48 else 3 if c[0] == 45 else 0), .6 * lvl), s + b(k / 2), 1, .3)
    bars(t0, t1, bar)

happy(0, T['brushIn'])
# break: A minor ostinato, denser, impact on the downbeat
for k in range(int((T['silence'] - T['brushIn']) / (BEAT / 2))):
    s = T['brushIn'] + k * BEAT / 2
    add(mus, pizz([45, 45, 52, 45][k % 4], .8 + .2 * (k % 2 == 0)), s, 1, -.1)
    if k % 4 == 2 and s > T['impact']: add(mus, toypiano(69 if k % 8 == 2 else 68, .5), s, 1, .3)
add(mus, thump(1.0, 55), T['impact'], 1.2)
# rebuild: soft major, glock answers each snap (ascending arpeggio)
happy(T['music2'], T['reveal'], .7, mel=False)
for i, s in enumerate(snaps): add(mus, glock([72, 76, 79, 84, 88, 91, 96][i], .9), s, 1, .25 * (-1) ** i)
# reveal: brass swell + full band, resolve at the CTA, gentle tail
add(mus, brass([60, 64, 67], T['cta'] - T['reveal'] + .6, 1), T['reveal'] - .3, 1)
happy(T['reveal'], T['cta'], 1.1)
add(mus, toypiano(72, .8, 2.5), T['cta'], 1); add(mus, toypiano(76, .6, 2.5), T['cta'], 1, .2); add(mus, glock(84, .9, 2.5), T['cta'], 1, -.2)
add(mus, pizz(36, 1, 1.2), T['cta'], 1)
happy(T['cta'] + 4 * BEAT, min(DUR, 32.0) - 1.0, .45, mel=True)
fade = np.ones(len(mus)); e1 = int((DUR - 1.2) * SR); fade[e1:] = np.linspace(1, 0, len(fade) - e1).clip(0); mus *= fade[:, None]
mus[int(T['silence'] * SR):int(T['music2'] * SR)] *= 0   # dead silence

# —— foley ——
fx = np.zeros_like(mus)
for e in EV:
    t, v, p = e['t'], e.get('v', 1), e.get('pitch', 1)
    k = e['type']
    if k == 'click': add(fx, click(p, v), t, .9)
    elif k == 'clack': add(fx, clack(p, v), t, .8, rng.uniform(-.4, .4))
    elif k == 'crash': add(fx, crash(v), t, 1.1)
    elif k == 'whoosh': add(fx, whoosh(e.get('d', .35), v), t, .6)
    elif k == 'scrape': add(fx, scrape(v), t, .7, .3)
    elif k == 'rattle': add(fx, rattle(e.get('d', 2), v), t, .7)
    elif k == 'drip': add(fx, drip(v), t, .8, .35)
    elif k == 'slide': add(fx, slide(e.get('d', .6), v), t, .8, -.4)
    elif k == 'ding': add(fx, ding(v), t, .6)
    elif k == 'pop': add(fx, pop(v), t, .35)
# room tone: quiet bathroom air, always on
room = lp(brown(DUR + 2), 500) * .012
mix = mus * .55 + fx + room[:len(mus), None]
mix = mix[:int(DUR * SR)]
for c in range(2): mix[:, c] = limit(mix[:, c], .95)
sf.write(out, mix.astype(np.float32), SR)
print('wrote', out, f'{DUR:.2f}s')
