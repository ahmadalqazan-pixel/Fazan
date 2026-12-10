"""Score + foley + mix -> out/mix.wav. Reads events.json (exported from the page). Run with $LIB/.venv/bin/python."""
import json, os, sys
import numpy as np, soundfile as sf
LIB = os.environ['LIB']; sys.path.insert(0, os.path.join(LIB, 'core', 'audio'))
import sampler as S, sfx as X
from sfx import SR

HERE = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(os.path.join(HERE, 'events.json')))
DUR, EV = D['dur'], D['ev']
N = int(DUR * SR)
X._rng = np.random.default_rng(7); S.seed(7)

def at(kind): return [e for e in EV if e['type'] == kind]
T0 = at('music')[0]['t']                 # bar 1, beat 1 = the turn
B = 60 / at('music')[0]['bpm']           # 0.6 s per beat, bar = 2.4 s
bar = lambda n, beat=0: T0 + ((n - 1) * 4 + beat) * B
gap0 = at('silence')[0]['t']; gap1 = gap0 + at('silence')[0]['d']
drop = at('drop')[0]['t']

# ---------- music: Jingle Bells chorus (public domain), C major, 100 bpm ----------
ev = []
# hook: a low cello C under the question, gone before the breath
ev.append(dict(t=0.0, inst='cellos', pitch='C3', dur=2.3, vel=.35, gain=.22, attack=.8, release=.3))
CH = {'C': ['C4', 'G4', 'E5'], 'F': ['C4', 'F4', 'A4'], 'D': ['D4', 'F#4', 'A4'], 'G': ['D4', 'G4', 'B4']}
ROOT = {'C': 'C2', 'F': 'F2', 'D': 'D2', 'G': 'G2'}
for n, c in enumerate(['C', 'C', 'C', None, 'F', 'C', 'D', 'G', 'C'], 1):
    if c is None: continue
    d = 3.4 if n == 9 else 2.4
    for p, pan in zip(CH[c], (-.35, .35, 0)):
        ev.append(dict(t=bar(n), inst='vibraphone_bowed', pitch=p, dur=d, vel=.5, pan=pan, gain=.3, attack=.25, release=1.0))
    ev.append(dict(t=bar(n), inst='cellos', pitch=ROOT[c], dur=d, vel=.4, gain=.28, attack=.3, release=.8))
    for b in (0, 2):   # soft vibraphone on beats 1 and 3, a warm pulse
        ev.append(dict(t=bar(n, b), inst='vibraphone', pitch=CH[c][b // 2], dur=1.1, vel=.4, pan=-.15, gain=.18))
# bar 4: the chord before the freeze, then the 25 % lands on its own chord
for p, pan in zip(CH['C'], (-.35, .35, 0)):
    ev.append(dict(t=bar(4), inst='vibraphone_bowed', pitch=p, dur=gap0 - bar(4), vel=.5, pan=pan, gain=.3, attack=.2, release=.05))
    ev.append(dict(t=drop, inst='vibraphone', pitch=p, dur=2.0, vel=.7, pan=pan, gain=.3))
ev.append(dict(t=drop, inst='cellos', pitch='C2', dur=1.2, vel=.5, gain=.3, attack=.05, release=.8))
MEL = {1: [(0, 'E6', 1), (1, 'E6', 1), (2, 'E6', 2)], 2: [(0, 'E6', 1), (1, 'E6', 1), (2, 'E6', 2)],
       3: [(0, 'E6', 1), (1, 'G6', 1), (2, 'C6', 1.5), (3.5, 'D6', .5)],
       5: [(0, 'F6', 1), (1, 'F6', 1), (2, 'F6', 1.5), (3.5, 'F6', .5)],
       6: [(0, 'F6', 1), (1, 'E6', 1), (2, 'E6', 1), (3, 'E6', .5), (3.5, 'E6', .5)],
       7: [(0, 'E6', 1), (1, 'D6', 1), (2, 'D6', 1), (3, 'E6', 1)],
       8: [(0, 'D6', 2), (2, 'G6', 2)], 9: [(0, 'C6', 4)]}
for n, notes in MEL.items():
    for b, p, d in notes:
        t = bar(n, b) + .02
        ev.append(dict(t=t, inst='glockenspiel', pitch=p, dur=d * B * 1.6, vel=.55, pan=.15, gain=.30))
        ev.append(dict(t=t, inst='hand_chimes', pitch=p[0] + p[1:-1] + str(int(p[-1]) - 1), dur=d * B * 1.6, vel=.5, pan=-.15, gain=.26))
# sleigh bells on the off-beats (not in bar 4, one last shake on the final chord)
for n in [1, 2, 3, 5, 6, 7, 8]:
    for k in range(4):
        ev.append(dict(t=bar(n, k + .5), inst='sleighbells', pitch=None, vel=.45 if k % 2 else .55, pan=.25, gain=.15))
ev.append(dict(t=bar(9), inst='sleighbells', pitch=None, vel=.6, pan=.25, gain=.2))
music = S.room(S.render(ev, dur=DUR + 2, master=False), size=.55, mix=.28)[:N]

# the freeze: music to digital zero, the first sound after it is the 25 % landing
g = np.ones(N, np.float32); a, b = int(gap0 * SR), int(gap1 * SR)
g[a:b] = 0; g[a - int(.03 * SR):a] = np.linspace(1, 0, int(.03 * SR))
music *= g[:, None]
music[N - int(.6 * SR):] *= np.linspace(1, 0, int(.6 * SR))[:, None] ** 2   # ring-out into the last frame

# ---------- foley ----------
fx = np.zeros((N + 2 * SR, 2), np.float32)
glock = S.load('glockenspiel')
for e in at('tick'):
    X.add(fx, X.click(pitch=1.5, v=.22), e['t'], pan=.1 - .1 * e['i'])
    X.add(fx, S.note(glock, ['G6', 'C7', 'E7'][e['i']], .5, vel=.35) * .12, e['t'])
for e in at('tickRed'):
    X.add(fx, X.click(pitch=1.0, v=.16), e['t'])
    X.add(fx, X.lp(X.whoosh(.25, .12), 1800), e['t'] - .08)
for e in at('shimmer'):
    for k, p in enumerate(['C7', 'E7', 'G7', 'C8']):
        X.add(fx, S.note(glock, p, 1.2, vel=.4) * .12, e['t'] + k * .07, pan=.6 - .4 * k)
for e in at('whoosh'): X.add(fx, X.whoosh(.7, .2), e['t'] - .12, pan=.4)
for e in at('whooshSoft'): X.add(fx, X.lp(X.whoosh(.6, .12), 3000), e['t'] - .2, pan=-.3)
for e in at('click'): X.add(fx, X.click(pitch=1.25, v=.2), e['t'])
for e in at('expand'):   # UI expand: a short rising air + a glass tap on the cut
    X.add(fx, X.hp(X.whoosh(.3, .16), 700), e['t'] - .04)
    X.add(fx, X.click(pitch=1.7, v=.14), e['t'])
for e in at('grain'): X.add(fx, X.click(pitch=2.2, v=.08), e['t'], pan=.3)
for e in at('lock'): X.add(fx, X.click(pitch=1.1, v=.22), e['t'])
for e in at('drop'):   # felt mallet + sine drop
    X.add(fx, X.thump(.5, f=58), e['t'])
    X.add(fx, X.ding(.08), e['t'])
for e in at('retract'): X.add(fx, X.lp(X.whoosh(.45, .22), 2200), e['t'] - .05)   # the light going out
for e in at('bubble'): X.add(fx, X.pop(.16), e['t'])
for e in at('typing'):
    for k in range(3): X.add(fx, X.click(pitch=2.0, v=.06), e['t'] + k * .1, pan=-.3)
for e in at('land'):   # four tiles, one beat: a stacked tick
    for k in range(4): X.add(fx, X.click(pitch=1.2 + .15 * k, v=.12), e['t'] + k * .004, pan=.45 - .3 * k)
fx = S.room(fx[:N], size=.3, mix=.18)

# room tone (-60 dB): never digital zero except the freeze
room = X.lp(X.noise(DUR), 900)[:N]; room = room / np.abs(room).max() * 10 ** (-60 / 20)

# shortcut: no voiceover file in assets/, so no ducking yet; add assets/voiceover.* and duck music ~8 dB under it
mix = music + fx + room[:, None]
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix.astype(np.float32), SR, subtype='FLOAT')
print('mix', DUR, 's, peak', float(np.abs(mix).max()))
