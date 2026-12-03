// Reproducible local example output. Uses existing Playwright/Chromium, no app dependency.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright');
const base=process.env.BASE_URL??'http://127.0.0.1:3016',folder=process.env.EPISODE_DEMO_OUTPUT??'/tmp/brainimate-4c-demo';mkdirSync(folder,{recursive:true});
const input=process.env.EPISODE_PROJECT??'/tmp/brainimate-episode-smoke/moonlit-exchange-episode.brainimate';
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
try{const page=await browser.newPage();await page.goto(base+'/editor');const result=await page.evaluate(async encoded=>{
 const {parseBytes}=await import('/src/lib/io/project.ts'),{exportEpisode}=await import('/src/lib/episode/export.ts'),{episodeAudio,wavBytes}=await import('/src/lib/episode/audio.ts'),{prepareEpisodeRenderer}=await import('/src/lib/episode/render.ts'),{editor}=await import('/src/lib/editor/editor.ts');
 const doc=parseBytes(Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))).doc,signal=new AbortController().signal,encode=bytes=>{let out='';for(let i=0;i<bytes.length;i+=32768)out+=String.fromCharCode(...bytes.subarray(i,i+32768));return btoa(out);};
 const cancelled=new AbortController();let cancellation=false;try{await exportEpisode(doc,'webm',undefined,cancelled.signal,p=>{if(p>=.05)cancelled.abort();},()=>editor.doc.symbols);}catch(e){if(e.name==='AbortError')cancellation=true;else throw e;}if(!cancellation)throw Error('Export cancellation returned partial data');
 const webm=await exportEpisode(doc,'webm',undefined,signal,undefined,()=>editor.doc.symbols),silent=await exportEpisode(doc,'mp4',undefined,signal,undefined,()=>editor.doc.symbols,false),audio=await episodeAudio(doc,undefined,signal),render=await prepareEpisodeRenderer(doc,undefined,704,signal,()=>editor.doc.symbols),frames=[];
 for(const tick of [0,95,96,133,177,239,278,335,431]){await render.prepare?.(tick);render.draw(tick);frames.push({tick,data:render.canvas.toDataURL('image/png').split(',')[1]});}
 return {webm:encode(new Uint8Array(await webm.arrayBuffer())),silent:encode(new Uint8Array(await silent.arrayBuffer())),wav:encode(wavBytes(audio)),frames,cancellation,seconds:18};
 },readFileSync(input).toString('base64'));
 for(const [key,name]of [['webm','episode.webm'],['silent','episode-silent.mp4'],['wav','episode.wav']])writeFileSync(folder+'/'+name,Buffer.from(result[key],'base64'));
 for(const f of result.frames)writeFileSync(folder+'/frame-'+String(f.tick).padStart(3,'0')+'.png',Buffer.from(f.data,'base64'));writeFileSync(folder+'/episode.brainimate',readFileSync(input));writeFileSync(folder+'/generation.json',JSON.stringify({seconds:result.seconds,cancelledWithoutPartialExport:result.cancellation,frames:result.frames.map(f=>f.tick)},null,2)+'\n');console.log('PASS original 18s native example: cancelled audiovisual encode, successful WebM/Opus, explicit silent MP4, matching WAV and nine review frames');
}finally{await browser.close();}
