# Mix VO + bed + SFX per variant, normalise to -14 LUFS / -1 dBTP, mux onto silent render.
# usage: python3 mix.py A|B   (run from reel folder; needs build/ from render)
import json,subprocess,sys
v=sys.argv[1]; T=json.load(open('build/timings.json'))[v]; S=T['starts']
ins=[]; flt=[]
def add(f,at,gain=0):
    i=len(ins)//2; ins.extend(['-i',f'build/{f}'])
    flt.append(f"[{i}]adelay={int(at*1000)}:all=1,volume={gain}dB[a{i}]"); return f'a{i}'
vo=[add(f"vo_{c['k']}_f.wav",c['vo'],0) for c in T['cues']]
sfx=[add('sfx_hit.wav',0.95,-3)]+[add('sfx_whoosh.wav',s-0.1,-8) for s in S[1:]]
sfx+=[add('sfx_pop.wav',S[2]+1.3+0.8*i,-4) for i in range(4)]+[add('sfx_click.wav',S[3]+x,-6) for x in (1.3,2.0)]
sfx+=[add('sfx_pop.wav',S[4]+x,-4) for x in (1.6,2.4)]
b=len(ins)//2; ins.extend(['-stream_loop','1','-i','build/bed.wav'])  # last input: index math above stays valid
g=f"[{b}]volume=-15dB,afade=t=out:st=28.6:d=1.4[bed]"
graph=';'.join(flt)+';'+g+';'+''.join(f'[{x}]' for x in vo)+f"amix=inputs={len(vo)}:normalize=0[vo];[vo]asplit[vo1][vo2];"\
 +f"[bed][vo2]sidechaincompress=threshold=0.05:ratio=6:attack=20:release=300[duck];"\
 +''.join(f'[{x}]' for x in sfx)+f"amix=inputs={len(sfx)}:normalize=0[fx];"\
 +"[vo1][duck][fx]amix=inputs=3:normalize=0,apad=whole_dur=30,atrim=0:30,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[out]"
subprocess.run(['ffmpeg','-v','error','-y',*ins,'-filter_complex',graph,'-map','[out]','-ar','48000',f'build/mix_{v}.wav'],check=True)
out=f'reel-4-{"whatsapp" if v=="A" else "pharmacy"}.mp4'
subprocess.run(['ffmpeg','-v','error','-y','-i',f'build/silent_{v}.mp4','-i',f'build/mix_{v}.wav','-map','0:v','-map','1:a','-c:v','copy','-c:a','aac','-b:a','192k','-shortest','-movflags','+faststart',out],check=True)
print(out)
