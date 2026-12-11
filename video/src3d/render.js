const {chromium}=require('playwright'); const {spawn}=require('child_process');
(async()=>{const [html,f0,f1,out]=process.argv.slice(2); const FPS=30;
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}); const p=await b.newPage({viewport:{width:1080,height:1920}});
 await p.goto(html.startsWith('http')?html:'file://'+html); await p.waitForFunction(()=>window.READY===true,null,{timeout:60000}); await p.evaluate(()=>document.fonts.ready); await p.waitForTimeout(300);
 const ff=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate',''+FPS,'-i','-','-c:v','libx264','-preset','medium','-crf','12','-pix_fmt','yuv420p',out],{stdio:['pipe','inherit','inherit']});
 for(let f=+f0;f<+f1;f++){ await p.evaluate(t=>render(t),f/FPS);
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   const buf=await p.screenshot({type:'png'}); if(!ff.stdin.write(buf)) await new Promise(r=>ff.stdin.once('drain',r)); }
 ff.stdin.end(); await new Promise(r=>ff.on('close',r)); await b.close(); console.log('done',out);})();
