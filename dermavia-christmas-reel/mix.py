"""Score + foley + mix -> out/mix.wav. Reads events.json (exported from the page). Run with $LIB/.venv/bin/python.
20 s at 120 bpm (bar = 2 s), built to loop: whatever rings past the end is folded back onto the start."""
import json, os, sys
import numpy as np, soundfile as sf
LIB = os.environ['LIB']; sys.path.insert(0, os.path.join(LIB, 'core', 'audio'))
import sampler as S, sfx as X
from sfx import SR

HERE = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(os.path.join(HERE, 'events.json')))
DUR, EV = D['dur'], D['ev']
N = int(DUR * SR); TAIL = 3 * SR
X._rng = np.random.default_rng(7); S.seed(7)

def at(kind): return [e for e in EV if e['type'] == kind]
B = 60 / at('music')[0]['bpm']            # 0.5 s per beat, bar = 2 s
slam = at('slam')[0]['t']                 # the 25 % lands on bar 7: the grid is offset so its downbeat is the hit
O = slam - 24 * B
bar = lambda n, beat=0: O + ((n - 1) * 4 + beat) * B
assert abs(DUR - 40 * B) < 1e-6 and 0 <= O < B   # 10 bars = the film, so the loop folds onto the same grid

# ---------- music: Jingle Bells chorus (public domain), C major ----------
# bar 1 = the hook (pads only), bars 2-9 = the chorus under the bundles / 25 % / CTA, bar 10 = rest on C, back to bar 1
CH = {'C': ['C4', 'G4', 'E5'], 'F': ['C4', 'F4', 'A4'], 'D': ['D4', 'F#4', 'A4'], 'G': ['D4', 'G4', 'B4']}
ROOT = {'C': 'C2', 'F': 'F2', 'D': 'D2', 'G': 'G2'}
ev = []
for n, c in enumerate(['C', 'C', 'C', 'C', 'C', 'F', 'C', 'D', 'G', 'C'], 1):
    for p, pan in zip(CH[c], (-.35, .35, 0)):
        ev.append(dict(t=bar(n), inst='vibraphone_bowed', pitch=p, dur=2.0, vel=.5, pan=pan, gain=.28 if n > 1 else .22, attack=.2, release=.9))
    ev.append(dict(t=bar(n), inst='cellos', pitch=ROOT[c], dur=2.0, vel=.4, gain=.26, attack=.25, release=.7))
    if 1 < n < 10:
        for b in (0, 2):   # vibraphone pulse on beats 1 and 3
            ev.append(dict(t=bar(n, b), inst='vibraphone', pitch=CH[c][b // 2], dur=.9, vel=.4, pan=-.15, gain=.17))
MEL = {1: [(0, 'E6', 1), (1, 'E6', 1), (2, 'E6', 2)], 2: [(0, 'E6', 1), (1, 'E6', 1), (2, 'E6', 2)],
       3: [(0, 'E6', 1), (1, 'G6', 1), (2, 'C6', 1.5), (3.5, 'D6', .5)], 4: [(0, 'E6', 4)],
       5: [(0, 'F6', 1), (1, 'F6', 1), (2, 'F6', 1.5), (3.5, 'F6', .5)],
       6: [(0, 'F6', 1), (1, 'E6', 1), (2, 'E6', 1), (3, 'E6', .5), (3.5, 'E6', .5)],
       7: [(0, 'E6', 1), (1, 'D6', 1), (2, 'D6', 1), (3, 'E6', 1)],
       8: [(0, 'D6', 2), (2, 'G6', 2)], 9: [(0, 'C6', 4)]}
for k, notes in MEL.items():
    for b, p, d in notes:
        t = bar(k + 1, b) + .02
        if slam - .3 < t < slam: continue    # the beat before the 25 % stays empty
        ev.append(dict(t=t, inst='glockenspiel', pitch=p, dur=d * B * 1.6, vel=.55, pan=.15, gain=.28))
        ev.append(dict(t=t, inst='hand_chimes', pitch=p[:-1] + str(int(p[-1]) - 1), dur=d * B * 1.6, vel=.5, pan=-.15, gain=.24))
for n in range(2, 10):   # sleigh bells on the off-beats under the chorus
    for k in range(4):
        if not (slam - .3 < bar(n, k + .5) < slam):
            ev.append(dict(t=bar(n, k + .5), inst='sleighbells', pitch=None, vel=.45 if k % 2 else .55, pan=.25, gain=.14))
for k in range(4):       # the hook: a light shake only, so the first second reads as the line, not the band
    ev.append(dict(t=bar(1, k + .5), inst='sleighbells', pitch=None, vel=.3, pan=.25, gain=.08))
music = S.room(S.render(ev, dur=DUR + 3, master=False), size=.55, mix=.28)[:N + TAIL]
# the breath before the 25 %: music to zero for a quarter second
g = np.ones(len(music), np.float32); a, b = int((slam - .25) * SR), int(slam * SR)
g[a:b] = 0; g[a - int(.03 * SR):a] = np.linspace(1, 0, int(.03 * SR))
music *= g[:, None]

# ---------- foley ----------
fx = np.zeros((N + TAIL, 2), np.float32)
glock = S.load('glockenspiel')
for e in at('whoosh'): X.add(fx, X.whoosh(.7, .2), e['t'] - .12, pan=.4)
for e in at('shimmer'):
    for k, p in enumerate(['C7', 'E7', 'G7', 'C8']):
        X.add(fx, S.note(glock, p, 1.2, vel=.4) * .12, e['t'] + k * .07, pan=.6 - .4 * k)
for e in at('whip'): X.add(fx, X.hp(X.whoosh(.4, .2), 400), e['t'], pan=-.3)          # camera to the next bundle
for e in at('click'): X.add(fx, X.click(pitch=1.25, v=.18), e['t'])
for e in at('strike'): X.add(fx, X.bp(X.noise(.14), 2500, 7000) * np.linspace(1, .2, int(round(.14 * SR))) * .05, e['t'], pan=.2)
for e in at('price'):    # the new price: a two-note glock lift
    X.add(fx, S.note(glock, 'G6', .6, vel=.45) * .14, e['t'])
    X.add(fx, S.note(glock, 'C7', .8, vel=.5) * .16, e['t'] + .08)
for e in at('glint'): X.add(fx, S.note(glock, 'E8' if e['t'] < slam else 'C8', .5, vel=.3) * .07, e['t'] + .05, pan=.5)
for e in at('expand'):   # UI expand: a short rising air + a glass tap on the cut
    X.add(fx, X.hp(X.whoosh(.3, .16), 700), e['t'] - .04)
    X.add(fx, X.click(pitch=1.7, v=.14), e['t'])
for e in at('slam'):     # 25 %: one hit
    X.add(fx, X.thump(.6, f=55), e['t'])
    X.add(fx, X.ding(.08), e['t'])
    for k, p in enumerate(['C6', 'E6', 'G6', 'C7']):
        X.add(fx, S.note(glock, p, 1.4, vel=.6) * .12, e['t'], pan=-.3 + .2 * k)
for e in at('bubble'): X.add(fx, X.pop(.16), e['t'])
for e in at('land'):     # four tiles, one beat: a stacked tick
    for k in range(4): X.add(fx, X.click(pitch=1.2 + .15 * k, v=.12), e['t'] + k * .004, pan=.45 - .3 * k)
fx = S.room(fx, size=.3, mix=.18)[:N + TAIL]

mix = music + fx
mix[:TAIL] += mix[N:N + TAIL]            # loop: the tail of bar 10 rings into bar 1
mix = mix[:N]
room = X.lp(X.noise(DUR), 900)[:N]; room = room / np.abs(room).max() * 10 ** (-60 / 20)   # room tone, -60 dB
mix += room[:, None]
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix.astype(np.float32), SR, subtype='FLOAT')
print('mix', DUR, 's, peak', float(np.abs(mix).max()))
