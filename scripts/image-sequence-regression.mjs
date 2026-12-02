import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
// Optional developer regression: uses an existing Playwright installation, no app dependency.
const { chromium, devices } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const base = process.env.BASE_URL ?? 'http://127.0.0.1:3001';
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE ?? '/usr/bin/chromium',headless:true,args:['--no-sandbox']});
try {
 const context = await browser.newContext({...devices['iPhone 13'],acceptDownloads:true});
 await context.addInitScript(()=>{ delete window.showSaveFilePicker; delete window.showOpenFilePicker; });
 const page = await context.newPage(), errors = [], external = [];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('request',r=>{if(!r.url().startsWith(base)&&!r.url().startsWith(base.replace('http:','ws:'))&&!/^(data|blob):/.test(r.url())) external.push(r.url());});
 await page.goto(`${base}/editor`);
 await page.getByRole('dialog').waitFor();
 await page.getByRole('button',{name:'Close',exact:true}).click();
 await page.evaluate(async()=>{const {editor}=await import('/src/lib/editor/editor.ts');editor.newDoc(64,64,24);const {setGroup}=await import('/src/lib/stores/preferences.ts');setGroup('general',{autosave:false});});
 const state = () => page.evaluate(async()=>{const {editor}=await import('/src/lib/editor/editor.ts');return JSON.parse(JSON.stringify(editor.doc));});
 const open = async()=>{await page.getByRole('button',{name:'Image sequence animation',exact:true}).click();await page.getByRole('dialog',{name:'Image sequence animation',exact:true}).waitFor();};
 await open();
 const dialog = page.getByRole('dialog',{name:'Image sequence animation',exact:true});
 const jpeg = await page.evaluate(()=>{const c=document.createElement('canvas');c.width=c.height=64;const ctx=c.getContext('2d');ctx.fillStyle='#ee6611';ctx.fillRect(0,0,64,64);return c.toDataURL('image/jpeg',0.95).split(',')[1];});
 const chooser = page.waitForEvent('filechooser');await dialog.getByRole('button',{name:'Choose images',exact:true}).tap();
 await(await chooser).setFiles([
  {name:'art10.png',mimeType:'image/png',buffer:readFileSync('static/examples/image-sequence/art10.png')},
  {name:'art2.jpg',mimeType:'image/jpeg',buffer:Buffer.from(jpeg,'base64')},
  {name:'art1.png',mimeType:'image/png',buffer:readFileSync('static/examples/image-sequence/art1.png')},
  {name:'unsupported.heic',mimeType:'image/heic',buffer:Buffer.from('not a supported image')}
 ]);
 await dialog.getByRole('button',{name:'Place 3 images on timeline',exact:true}).waitFor();
 assert.match(await dialog.getByRole('alert').innerText(),/unsupported.heic/);
 const pending = dialog.getByRole('list',{name:'Pending images'});
 assert.match(await pending.locator('li').nth(0).innerText(),/art1.png/);
 assert.match(await pending.locator('li').nth(1).innerText(),/art2.jpg/);
 assert.match(await pending.locator('li').nth(2).innerText(),/art10.png/);
 assert.equal((await state()).layers.length,1);
 await dialog.getByRole('button',{name:'Move pending image 1 later',exact:true}).tap();
 assert.match(await pending.locator('li').nth(0).innerText(),/art2.jpg/);
 await dialog.getByRole('button',{name:'Sort filenames',exact:true}).tap();
 await dialog.getByRole('button',{name:'Place 3 images on timeline',exact:true}).tap();
 const placed = await state();assert.equal(placed.layers.length,2);assert.equal(placed.layers[1].length,6);assert.equal(placed.fps,24);assert.deepEqual(placed.layers[1].keyframes.map(k=>k.frame),[0,2,4]);
 assert.equal(Object.values(placed.assets).find(a=>a.name==='art2.jpg').data,`data:image/jpeg;base64,${jpeg}`);
 const original = readFileSync('static/examples/image-sequence/art1.png').toString('base64');
 assert.equal(Object.values(placed.assets).find(a=>a.name==='art1.png').data,`data:image/png;base64,${original}`);
 console.log('PASS real PNG/JPEG decoding, numerical ordering, partial error, pending reorder, no premature edits, original bytes, default 12 artwork FPS');
 await dialog.getByRole('spinbutton',{name:'Hold for artwork 1',exact:true}).tap();
 await dialog.getByRole('textbox',{name:'Hold for artwork 1',exact:true}).fill('5');
 await dialog.getByRole('textbox',{name:'Hold for artwork 1',exact:true}).press('Enter');
 assert.equal((await state()).layers[1].length,9);
 await dialog.getByRole('button',{name:'Move artwork 1 later',exact:true}).tap();
 assert.equal((await state()).layers[1].keyframes[1].label,'art1.png');
 await dialog.getByRole('button',{name:'Duplicate artwork 2',exact:true}).tap();
 assert.equal((await state()).layers[1].keyframes.length,4);
 await dialog.getByRole('button',{name:'Delete artwork 3',exact:true}).tap();
 assert.equal((await state()).layers[1].keyframes.length,3);
 await dialog.getByRole('button',{name:'Undo',exact:true}).tap();assert.equal((await state()).layers[1].keyframes.length,4);
 await dialog.getByRole('button',{name:'Redo',exact:true}).tap();assert.equal((await state()).layers[1].keyframes.length,3);
 await dialog.getByRole('button',{name:'Select artwork 2',exact:true}).tap();
 await dialog.getByRole('button',{name:'Onion skin',exact:true}).tap();
 assert.equal(await dialog.getByAltText('Previous artwork onion ghost').isVisible(),true);
 assert.equal(await dialog.getByAltText('Next artwork onion ghost').isVisible(),true);
 await dialog.getByRole('button',{name:'Next scene frame',exact:true}).tap();
 await dialog.getByRole('button',{name:'Previous scene frame',exact:true}).tap();
 await dialog.getByRole('button',{name:'Play sequence',exact:true}).tap();
 await dialog.getByRole('button',{name:'Pause sequence',exact:true}).tap();
 console.log('PASS touch holds, reordering, duplicate/delete, undo/redo, onion comparison, scene stepping, play/pause');
 for(const [width,height] of [[320,568],[390,844],[844,390],[768,1024],[1440,900]]) {
  await page.setViewportSize({width,height});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth));
  await dialog.getByRole('button',{name:'Preview scene',exact:true}).scrollIntoViewIfNeeded();
 }
 await page.setViewportSize({width:390,height:844});
 await page.screenshot({path:'/tmp/brainimate-2a-sequence-mobile.png'});
 await dialog.getByRole('button',{name:'Preview scene',exact:true}).tap();
 const expected = await state();
 const download = page.waitForEvent('download');await page.getByRole('button',{name:'Save project',exact:true}).click();await(await download).saveAs('/tmp/brainimate-2a-roundtrip.brainimate');
 await page.evaluate(async()=>{const {createDocument}=await import('/src/lib/io/files.ts');createDocument(128,128,30);});
 assert.equal(Object.keys((await state()).assets).length,0);
 const picker = page.waitForEvent('filechooser');await page.getByRole('button',{name:'Open a file',exact:true}).click();await(await picker).setFiles('/tmp/brainimate-2a-roundtrip.brainimate');
 await page.waitForFunction(async()=>{const {editor}=await import('/src/lib/editor/editor.ts');return editor.doc.layers.length===2&&Object.keys(editor.doc.assets).length===3;});
 assert.deepEqual((await state()).layers,expected.layers);assert.deepEqual((await state()).assets,expected.assets);
 console.log('PASS native-download fallback project save/reopen preserves all originals, timing, edits and metadata; five responsive viewports');
 const pixels = await page.evaluate(async()=>{const {editor}=await import('/src/lib/editor/editor.ts');const {frameCanvas,prepareExport}=await import('/src/lib/io/render.ts');const {placeSequence}=await import('/src/lib/editor/image-sequence.ts');const {prepareSequence}=await import('/src/lib/io/image-sequence.ts');const files=await Promise.all([1,2,10].map(async n=>new File([await(await fetch(`/examples/image-sequence/art${n}.png`)).blob()],`art${n}.png`,{type:'image/png'})));const prepared=await prepareSequence(files);editor.newDoc(64,64,24);placeSequence(prepared.images,{artworkFps:12,sceneFps:24,fit:true});await prepareExport(editor.doc);const out=frameCanvas(editor.doc,64,64,true,true);out.draw(0);return {corner:[...out.ctx.getImageData(0,0,1,1).data],ball:[...out.ctx.getImageData(14,32,1,1).data]};});
 assert.equal(pixels.corner[3],0);assert.deepEqual(pixels.ball,[50,170,230,255]);
 // A seek event can precede compositor presentation. Sample an actual decoded
 // video-frame callback at slow playback, with a strict target timestamp window.
 // Keep the existing opacity/color/motion assertions and verify sample timestamps.
 const exports = await page.evaluate(async()=>{const {editor}=await import('/src/lib/editor/editor.ts');const {exportVideo,canExport}=await import('/src/lib/io/video.ts');const {exportGif}=await import('/src/lib/io/gif.ts');const range={from:0,to:editor.length()-1};const results={};for(const format of ['mp4','webm']){if(await canExport(format,64,64)){const blob=await exportVideo(editor.doc,{format,range,scale:1,quality:0.8,transparent:false});const url=URL.createObjectURL(blob),v=document.createElement('video');v.src=url;await new Promise((resolve,reject)=>{v.onloadeddata=resolve;v.onerror=()=>reject(Error('Unplayable '+format));});const c=document.createElement('canvas');c.width=c.height=64;const ctx=c.getContext('2d');v.muted=true;v.playsInline=true;v.playbackRate=.1;v.style.cssText='position:fixed;left:0;top:0;width:64px;height:64px;pointer-events:none';document.body.appendChild(v);const sampleTimes=[];const presented=t=>new Promise((resolve,reject)=>{let settled=false,id;const timer=setTimeout(()=>{settled=true;v.pause();if(id)v.cancelVideoFrameCallback(id);reject(Error('Timed out waiting for a presented decoded video frame'));},10000);const next=()=>{id=v.requestVideoFrameCallback((_,meta)=>{if(settled)return;if(v.seeking||Math.abs(meta.mediaTime-t)>1/24+.004){next();return;}sampleTimes.push({target:t,actual:meta.mediaTime});settled=true;clearTimeout(timer);v.pause();ctx.drawImage(v,0,0);resolve([...ctx.getImageData(14,32,1,1).data]);});};v.pause();next();v.currentTime=t;v.play().catch(e=>{if(!settled){settled=true;clearTimeout(timer);reject(e);}});});const first=await presented(.01),last=await presented(.2);v.remove();results[format]={size:blob.size,duration:v.duration,width:v.videoWidth,first,last,sampleTimes};URL.revokeObjectURL(url);}else results[format]='unavailable';}const gif=await exportGif(editor.doc,{range,scale:1,fps:12,loop:true,transparent:true,dither:false});results.gif={size:gif.size,signature:new TextDecoder().decode(new Uint8Array(await gif.slice(0,6).arrayBuffer()))};return results;});
 assert.ok(exports.gif.size>0);assert.match(exports.gif.signature,/GIF8/);
 for(const format of ['mp4','webm']) if(exports[format]!=='unavailable'){assert.ok(exports[format].size>0);assert.equal(exports[format].width,64);assert.equal(exports[format].first[3],255);assert.ok(exports[format].first[2]>exports[format].first[0]+80);assert.ok(exports[format].last[0]>240);assert.notDeepEqual(exports[format].first,exports[format].last);assert.ok(Math.abs(exports[format].duration-6/24)<0.01);}
 console.log('PASS original transparent pixels through existing export renderer; existing video/GIF exports '+JSON.stringify(exports));
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);console.log('PASS no browser errors or external requests');
} finally { await browser.close(); }
