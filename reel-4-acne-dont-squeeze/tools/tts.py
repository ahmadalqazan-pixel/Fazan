# usage: tts.py scenes.json outdir  -> vo_s1..s5, vo_s5b mp3 (ar-IQ Bassel)
import asyncio,json,ssl,sys,subprocess
import edge_tts, edge_tts.network as n, edge_tts.communicate as c
ctx=ssl.create_default_context(cafile='/root/.ccr/ca-bundle.crt'); n.SSL_CTX=ctx; c.SSL_CTX=ctx
d=json.load(open(sys.argv[1])); out=sys.argv[2]; rate=sys.argv[3] if len(sys.argv)>3 else '+8%'
lines={f"s{s['id']}":(s['voiceover'],s['end']-s['start']) for s in d['scenes']}
lines['s5b']=(d['variant_b_pharmacy']['voiceover'],6)
async def main():
    for k,(t,dur) in lines.items():
        await edge_tts.Communicate(t,'ar-IQ-BasselNeural',rate=rate).save(f'{out}/vo_{k}.mp3')
        l=float(subprocess.check_output(['ffprobe','-v','0','-show_entries','format=duration','-of','csv=p=0',f'{out}/vo_{k}.mp3']))
        print(k,dur,round(l,2),'OVER' if l>dur-0.3 else 'ok')
asyncio.run(main())
