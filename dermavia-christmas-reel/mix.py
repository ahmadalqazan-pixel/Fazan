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
music_t0 = at('music')[0]['t']
B = 60 / at('music')[0]['bpm']          # 0.6 s per beat

# ---------- music: Jingle Bells (public domain), key C, from the turn ----------
ev = []
# hook drone: a low cello C under the question, gone at the breath
ev += [dict(t=0.0, inst='cellos', pitch='C3', dur=2.5, vel=.35, pan=0, gain=.22, attack=.8, release=.4)]
# the turn: bowed vibraphone + cello pad
for p, pan in [('C4', -.3), ('G4', .3), ('E5', 0)]:
    ev.append(dict(t=music_t0, inst='vibraphone_bowed', pitch=p, dur=2.6, vel=.55, pan=pan, gain=.35, attack=.25, release=1.2))
ev.append(dict(t=music_t0, inst='cellos', pitch='C2', dur=2.6, vel=.4, pan=0, gain=.3, attack=.3, release=1.0))
ev.append(dict(t=music_t0 + 4 * B, inst='vibraphone_bowed', pitch='F4', dur=1.4, vel=.5, pan=-.3, gain=.3, attack=.2, release=1.2))
ev.append(dict(t=music_t0 + 4 * B, inst='vibraphone_bowed', pitch='A4', dur=1.4, vel=.5, pan=.3, gain=.3, attack=.2, release=1.2))
# melody: E E E-  E E E-  (glockenspiel, chimes an octave below)
for b, d in [(0, 1), (1, 1), (2, 2), (4, 1), (5, 1), (6, 2)]:
    t = music_t0 + b * B + .02
    ev.append(dict(t=t, inst='glockenspiel', pitch='E6', dur=d * B * 1.5, vel=.55, pan=.15, gain=.32))
    ev.append(dict(t=t, inst='hand_chimes', pitch='E5', dur=d * B * 1.5, vel=.5, pan=-.15, gain=.28))
# sleigh bells on the off-beats
for k in range(8):
    ev.append(dict(t=music_t0 + (k + .5) * B, inst='sleighbells', pitch=None, vel=.45 if k % 2 else .55, pan=.25, gain=.18))
music = S.room(S.render(ev, dur=DUR + 1, master=False), size=.55, mix=.28)[:N]

# ---------- foley ----------
fx = np.zeros((N + SR, 2), np.float32)
for e in at('tick'):
    X.add(fx, X.click(pitch=1.5, v=.22), e['t'], pan=.1 - .1 * e['i'])
    X.add(fx, S.note(S.load('glockenspiel'), ['G6', 'C7', 'E7'][e['i']], .5, vel=.35) * .12, e['t'])
for e in at('tickRed'):
    X.add(fx, X.click(pitch=1.0, v=.16), e['t'])
    X.add(fx, X.lp(X.whoosh(.25, .12), 1800), e['t'] - .08)
for e in at('shimmer'):
    for k, p in enumerate(['C7', 'E7', 'G7', 'C8']):
        X.add(fx, S.note(S.load('glockenspiel'), p, 1.2, vel=.4) * .12, e['t'] + k * .07, pan=.6 - .4 * k)
for e in at('whoosh'): X.add(fx, X.whoosh(.9, .2), e['t'] - .25, pan=.4)
for e in at('whooshSoft'): X.add(fx, X.lp(X.whoosh(.6, .12), 3000), e['t'] - .2, pan=-.3)
for e in at('click'): X.add(fx, X.click(pitch=1.25, v=.2), e['t'])
fx = S.room(fx[:N], size=.3, mix=.18)

# room tone (-60 dB), never digital zero under the breath
room = X.lp(X.noise(DUR), 900)[:N]; room = room / np.abs(room).max() * 10 ** (-60 / 20)

# music ducks ~8 dB under voice windows (none yet: no voiceover file in assets/)
mix = music + fx + room[:, None]
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix.astype(np.float32), SR, subtype='FLOAT')
print('mix', DUR, 's, peak', float(np.abs(mix).max()))
