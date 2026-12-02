# Voice-over (timeline.json) + earshot sound effects → out/mix.wav, mastered to -14 LUFS, then muxed into in-this-skin.mp4
import json, subprocess
TL = json.load(open('timeline.json')); S = {s['id']: s for s in TL['shots']}
END = TL['duration']
# (file, start s, gain dB, extra filter)
fx = [
    ('audio/sfx_day.flac', 0, -16, f"afade=t=out:st={S[3]['end'] - 1.2}:d=1.2"),
    ('audio/sfx_night.flac', S[4]['start'], -22, f"afade=t=in:d=1,afade=t=out:st={S[7]['end'] - S[4]['start'] - 1}:d=1"),
    ('audio/sfx_drone.flac', S[4]['start'], -14, f"afade=t=in:d=3,afade=t=out:st={S[11]['start'] - S[4]['start'] - 1.5}:d=1.5"),
    ('audio/sfx_clock.flac', S[4]['start'], -20, f"apad=whole_dur=1,aloop=loop={int(S[6]['end'] - S[4]['start'])}:size=48000"),
    ('audio/sfx_click.flac', S[6]['start'] + 0.42 * (S[6]['end'] - S[6]['start']), -8, ''),
    ('audio/sfx_steps.flac', S[7]['start'] + 0.2, -10, ''),
    ('audio/sfx_door.flac', S[9]['start'], -6, ''),
    ('audio/sfx_chime.flac', S[11]['start'], -8, ''),
]
ins, chains = [], []
def add(f, at, gain, flt):
    i = len(ins) // 2; ins.extend(['-i', f])
    chain = f"[{i}]aresample=48000,aformat=channel_layouts=stereo" + (',' + flt if flt else '') + f",volume={gain}dB,adelay={int(at * 1000)}:all=1[a{i}]"
    chains.append(chain)
for v in TL['vo']: add(v['file'], v['at'], 0, f"atempo={TL['tempo']},highpass=f=70,acompressor=threshold=-20dB:ratio=3:attack=5:release=120")
for f in fx: add(*f)
n = len(ins) // 2
graph = ';'.join(chains) + ';' + ''.join(f'[a{i}]' for i in range(n)) + f"amix=inputs={n}:normalize=0,atrim=0:{END},loudnorm=I=-14:TP=-1.5:LRA=11[out]"
subprocess.run(['ffmpeg', '-v', 'error', '-y', *ins, '-filter_complex', graph, '-map', '[out]', '-ar', '48000', 'out/mix.wav'], check=True)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', 'out/video.mp4', '-i', 'out/mix.wav', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', 'in-this-skin.mp4'], check=True)
print('wrote in-this-skin.mp4')
