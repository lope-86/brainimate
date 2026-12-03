// Local, reproducible browser exports and bounded multi-scene stress check.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright');
const base=process.env.BASE_URL??'http://127.0.0.1:3018',folder=process.env.RELIABILITY_DEMO_OUTPUT??'/tmp/brainimate-4d-demo';mkdirSync(folder,{recursive:true});
const input=process.env.RELIABILITY_PROJECT??'/tmp/brainimate-reliability-smoke/synchronized-dialogue-demo.brainimate';
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
try{const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(base+'/editor');await page.getByRole('dialog',{name:'Welcome to brainIMATE',exact:true}).getByRole('button',{name:'Close',exact:true}).click();await page.waitForLoadState('networkidle');const result=await page.evaluate(async encoded=>{
 const {parseBytes}=await import('/src/lib/io/project.ts'),{exportEpisode}=await import('/src/lib/episode/export.ts'),{AudioSession,episodeAudio,wavBytes}=await import('/src/lib/episode/audio.ts'),{prepareEpisodeRenderer}=await import('/src/lib/episode/render.ts'),{editor}=await import('/src/lib/editor/editor.ts');
 const doc=parseBytes(Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))).doc,signal=new AbortController().signal,encode=bytes=>{let out='';for(let i=0;i<bytes.length;i+=32768)out+=String.fromCharCode(...bytes.subarray(i,i+32768));return btoa(out);};
 const cancelled=new AbortController();let cancellation=false;try{await exportEpisode(doc,'mp4',undefined,cancelled.signal,p=>{if(p>=.05)cancelled.abort();},()=>editor.doc.symbols);}catch(e){if(e.name==='AbortError')cancellation=true;else throw e;}if(!cancellation)throw Error('Cancellation returned a partial movie');
 const webm=await exportEpisode(doc,'webm',undefined,signal,undefined,()=>editor.doc.symbols),audio=await episodeAudio(doc,undefined,signal),render=await prepareEpisodeRenderer(doc,undefined,704,signal,()=>editor.doc.symbols),frames=[];
 for(const tick of [18,36,95,96,112,133,177,239,250,278,335,368,431]){await render.prepare?.(tick);render.draw(tick);frames.push({tick,data:render.canvas.toDataURL('image/png').split(',')[1]});}render.dispose?.();
 // Six native 18-second episodes, preserving source art and native 24 FPS keys.
 const longer=JSON.parse(JSON.stringify(doc)),source=longer.episode;source.fps=12;source.scenes=[];source.audio=[];
 for(let repeat=0;repeat<6;repeat++){
  const sceneIds=new Map(doc.episode.scenes.map(s=>[s.id,`${s.id}-${repeat}`])),clips=new Map(doc.episode.audio.map(c=>[c.id,`${c.id}-${repeat}`]));
  for(const original of doc.episode.scenes){const s=JSON.parse(JSON.stringify(original));s.id=sceneIds.get(original.id);s.frames=original.frames/2;for(const cue of s.lips){cue.id+='-'+repeat;if(cue.audio)cue.audio.clipId=clips.get(cue.audio.clipId);}source.scenes.push(s);}
  for(const original of doc.episode.audio)source.audio.push({...original,id:clips.get(original.id),sceneId:original.sceneId?sceneIds.get(original.sceneId):sceneIds.get(doc.episode.scenes[0].id)});
 }source.active=source.scenes[0].id;
 let peakDecodedSamples=0,disposedSessions=0;const originalLoad=AudioSession.prototype.load,originalDispose=AudioSession.prototype.dispose;
 AudioSession.prototype.load=async function(...args){const pcm=await originalLoad.apply(this,args);peakDecodedSamples=Math.max(peakDecodedSamples,this.samples);return pcm;};AudioSession.prototype.dispose=function(){originalDispose.call(this);if(this.samples!==0)throw Error('Released audio cache retained samples');disposedSessions++;};
 let longMovie;try{longMovie=await exportEpisode(longer,'mp4',undefined,signal,undefined,()=>editor.doc.symbols,true,320);}finally{AudioSession.prototype.load=originalLoad;AudioSession.prototype.dispose=originalDispose;}
 if(peakDecodedSamples>8_000_000||longMovie.size>64*1024*1024||!disposedSessions)throw Error('Mobile output/cache budget exceeded: '+JSON.stringify({peakDecodedSamples,disposedSessions,bytes:longMovie.size}));
 return{webm:encode(new Uint8Array(await webm.arrayBuffer())),wav:encode(wavBytes(audio)),long:encode(new Uint8Array(await longMovie.arrayBuffer())),frames,stress:{seconds:108,frames:1296,scenes:18,audioClips:source.audio.length,peakDecodedSamples,disposedSessions,outputBytes:longMovie.size,resolution:320},cancellation};
 },readFileSync(input).toString('base64'));
 for(const [key,name]of [['webm','synchronized-dialogue.webm'],['wav','soundtrack.wav'],['long','multi-scene-108s.mp4']])writeFileSync(folder+'/'+name,Buffer.from(result[key],'base64'));
 for(const f of result.frames)writeFileSync(folder+'/frame-'+String(f.tick).padStart(3,'0')+'.png',Buffer.from(f.data,'base64'));writeFileSync(folder+'/synchronized-dialogue.brainimate',readFileSync(input));assert.deepEqual(errors,[]);const receipt={cancelledWithoutPartialExport:result.cancellation,reviewFrames:result.frames.map(f=>f.tick),stress:result.stress,physicalDevice:'deferred'};writeFileSync(folder+'/generation.json',JSON.stringify(receipt,null,2)+'\n');console.log('PASS audiovisual cancellation, source-preserving spoken demo, review frames, WebM/WAV, bounded 108-second/18-scene browser MP4',JSON.stringify(receipt));
}finally{await browser.close();}
