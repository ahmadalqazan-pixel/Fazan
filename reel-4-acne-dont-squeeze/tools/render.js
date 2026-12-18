// usage: node render.js <dir> <variant A|B> <out.mp4|--stills t1,t2,..> [fps] [dur]
const {chromium}=require('playwright');const {spawn}=require('child_process');const fs=require('fs');
(async()=>{
 const [dir,variant,out,fps='30',dur='28']=process.argv.slice(2);
 const T=JSON.parse(fs.readFileSync(dir+'/build/timings.json'))[variant];
 const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1});
 await pg.addInitScript(t=>{window.TIMINGS=t},T);
 await pg.goto('file://'+dir+'/index.html');await pg.evaluate(()=>document.fonts.ready);
 if(out.startsWith('--stills')){for(const s of process.argv[5].split(',')){await pg.evaluate(([t,v])=>seek(t,v),[+s,variant]);await pg.screenshot({path:`${dir}/build/still_${variant}_${s}.png`});}await b.close();return;}
 const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate',fps,'-i','-','-c:v','libx264','-pix_fmt','yuv420p','-crf','18','-preset','medium',out],{stdio:['pipe','inherit','inherit']});
 const n=Math.round(+fps*+dur);
 for(let i=0;i<n;i++){await pg.evaluate(([t,v])=>seek(t,v),[i/+fps,variant]);ff.stdin.write(await pg.screenshot({type:'jpeg',quality:92}));}
 ff.stdin.end();await new Promise(r=>ff.on('close',r));await b.close();
})();
