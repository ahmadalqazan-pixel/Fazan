"""Sound for «ملف القضية #09» (30.6 s): Iraqi Arabic voiceover (vo/*.wav) + a light synth beat (118 bpm, A minor)
+ print-shop foley, all cued from events.json (the page's window.EV).
Music ducks ~8 dB under the voice and drops out just before so the green «مغلقة» stamp lands alone.
Run:  <LIB>/.venv/bin/python mix.py   (build.sh does)
"""
import json, os, sys
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
LIB = os.environ.get('LIB') or '/root/lemo-opuscar'
sys.path.insert(0, LIB)
from core.audio.sfx import SR, add, bp, lp, hp, noise, env_exp, t_, norm, thump, click, clack, whoosh, ding, pop, limit

HERE = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(os.path.join(HERE, 'events.json')))
DUR = float(D['dur']); EV = D['ev']; N = int(round(DUR * SR))
rng = np.random.default_rng(9)
M = {e['name']: e['t'] for e in EV if e['type'] == 'mark'}   # music cues, in played time


# ---------------- foley ----------------
def stamp(v=1.0):
    d = .5; tt = t_(d)
    boom = np.sin(2 * np.pi * np.cumsum(90 * np.exp(-tt * 9) + 42) / SR) * env_exp(d, .12)
    return norm(boom + lp(noise(d), 900) * env_exp(d, .03) * .9 + np.pad(click(.6), (0, len(tt) - len(click())))[:len(tt)] * .5) * v


def slam(v=1.0):
    d = .6; tt = t_(d)
    return norm(np.sin(2 * np.pi * 50 * tt * (1 - .3 * tt)) * env_exp(d, .16)
                + bp(noise(d), 200, 2500) * env_exp(d, .05) * .8 + hp(noise(d), 4000) * env_exp(d, .01) * .4) * v


def shutter(v=1.0):
    a = click(1.3, 1); b = click(.9, .8); out = np.zeros(int(.12 * SR)); out[:len(a)] += a; s = int(.06 * SR); out[s:s + len(b)] += b[:len(out) - s]
    return out * v


def swipe(v=1.0):
    return norm(hp(whoosh(.22), 900)) * v


def shine(v=1.0):
    d = 1.2; tt = t_(d); out = np.zeros(len(tt))
    for k, f in enumerate([1760, 2217, 2637, 3520]):
        s = int(k * .07 * SR); x = np.sin(2 * np.pi * f * tt[:len(tt) - s]) * env_exp(d, .35)[:len(tt) - s]; out[s:] += x * (.8 - k * .12)
    return norm(out + hp(noise(d), 7000) * env_exp(d, .25) * .15) * v


def gavel(v=1.0):
    d = .4; tt = t_(d)
    wood = sum(a * np.sin(2 * np.pi * f * tt) * env_exp(d, tau) for f, a, tau in [(820, .7, .03), (1460, .4, .02), (310, .8, .05)])
    return norm(wood + bp(noise(d), 600, 3000) * env_exp(d, .008) + np.sin(2 * np.pi * 60 * tt) * env_exp(d, .09) * .6) * v


FX = {'stamp': (stamp, .9), 'slam': (slam, .9), 'whoosh': (lambda v: whoosh(.4, v), .45), 'swipe': (swipe, .35), 'pop': (pop, .3),
      'shutter': (shutter, .45), 'ding': (ding, .22), 'shine': (shine, .3), 'gavel': (gavel, .85)}

fol = np.zeros((N, 2))
for e in EV:
    if e['type'] in FX:
        f, g = FX[e['type']]; add(fol, f(1.0).astype(float), e['t'], g * e.get('g', 1), e.get('pan', 0))

# ---------------- voice ----------------
vo = np.zeros(N)
for e in EV:
    if e['type'] != 'vo': continue
    x, sr = sf.read(os.path.join(HERE, 'vo', e['id'] + '.wav'))
    if x.ndim > 1: x = x.mean(1)
    x = resample_poly(x, SR, sr) if sr != SR else x
    x = hp(x, 90); s = int(e['t'] * SR); n = min(len(x), N - s); vo[s:s + n] += x[:n]
vo = norm(vo, .7)

# ---------------- music: 118 bpm, 8th-note synth bass, kick on beats, offbeat hats, a pluck motif ----------------
BPM = 118; B = 60 / BPM; mus = np.zeros((N, 2))
def kick():
    d = .3; tt = t_(d); return np.sin(2 * np.pi * np.cumsum(140 * np.exp(-tt * 28) + 45) / SR) * env_exp(d, .09)
def hat(): d = .05; return hp(noise(d), 7000) * env_exp(d, .012)
def bassnote(f, d):
    tt = t_(d); saw = 2 * ((tt * f) % 1) - 1; sq = np.sign(np.sin(2 * np.pi * f * tt))
    return lp(saw * .6 + sq * .4, 700) * np.minimum(1, tt / .005) * env_exp(d, d * .9)
def pluck(f, d=.5):
    tt = t_(d); return (np.sin(2 * np.pi * f * tt) + .35 * np.sin(2 * np.pi * 4 * f * tt) * env_exp(d, .03)) * env_exp(d, .16)
ROOT = [55.0, 55.0, 65.41, 49.0]          # A1 A1 C2 G1, one per bar
MOTIF = [440, 523.25, 659.25, 587.33, 523.25, 440, 392, 440]
t = 0.0; i = 0
while t < DUR:
    bar = int(t / (4 * B)); beat = i % 8
    in_drop = M['drop0'] <= t < M['drop1']
    if not in_drop:
        if beat % 2 == 0 and t >= M['beat']: add(mus, kick(), t, .9)
        if beat % 2 == 1: add(mus, hat(), t, .25, .3)
        add(mus, bassnote(ROOT[bar % 4] * (2 if beat in (3, 7) else 1), B / 2 * .95), t, .5)
        if M['pluck0'] <= t < M['pluck2'] and beat in (0, 3, 6): add(mus, pluck(MOTIF[(i // 2) % 8] * (1.5 if t > M['pluck1'] else 1)), t, .12, -.25 if beat == 3 else .25)
    t += B / 2; i += 1
mus[int(M['drop0'] * SR):int(M['drop1'] * SR)] = 0
# fade out at the end
e = np.ones(N); k = int(.8 * SR); e[-k:] = np.linspace(1, 0, k); mus *= e[:, None]

# sidechain: duck under the voice
venv = lp(np.abs(vo), 8, 1); venv = venv / (venv.max() + 1e-9)
duck = 1 - .6 * np.clip(venv * 3, 0, 1)
mus *= duck[:, None]

mix = fol * 1.0 + mus * .55 + np.stack([vo, vo], 1) * 1.0
mix = np.stack([limit(mix[:, 0], .95), limit(mix[:, 1], .95)], 1)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix.astype(np.float32), SR, subtype='FLOAT')
print('mix', DUR, 's →', os.path.join(HERE, 'out', 'mix.wav'))
