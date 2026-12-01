import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { zipSync, strToU8 } from 'fflate';
// Optional development check: uses an existing Playwright installation, no app dependency.
const {chromium,devices}=await import(process.env.PLAYWRIGHT_MODULE??'playwright');
const base=process.env.BASE_URL??'http://127.0.0.1:3001';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE??'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
try {
 const ctx=await browser.newContext({...devices['iPhone 13'],acceptDownloads:true});
 await ctx.addInitScript(()=>{delete window.showSaveFilePicker;delete window.showOpenFilePicker;});
 const page=await ctx.newPage(),errors=[],external=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('request',r=>{if(!r.url().startsWith(base)&&!r.url().startsWith(base.replace('http:','ws:'))&&!/^(data|blob):/.test(r.url()))external.push(r.url());});
 await page.goto(`${base}/editor`);await page.getByRole('dialog').waitFor();await page.getByRole('button',{name:'Close',exact:true}).click();
 await page.evaluate(async()=>{const {setGroup}=await import('/src/lib/stores/preferences.ts');setGroup('general',{autosave:false});});
 const onion=page.getByRole('button',{name:'Onion Skin',exact:true});
 await page.getByRole('button',{name:'Timeline',exact:true}).tap();
 assert.equal(await page.locator('#editor-timeline').isVisible(),false);
 for(const [width,height] of [[320,568],[390,844],[844,390],[956,440],[768,1024],[1024,768]]){
  await page.setViewportSize({width,height});const box=await onion.boundingBox();
  assert.ok(box&&box.width>=44&&box.height>=44&&box.x>=0&&box.x+box.width<=width&&box.y>=0&&box.y+box.height<=height,`Onion button visible at ${width}x${height}: ${JSON.stringify(box)}`);
  const previous=await onion.getAttribute('aria-pressed');await onion.tap();assert.notEqual(await onion.getAttribute('aria-pressed'),previous);
  assert.equal(await page.evaluate(async()=>{const {preferences}=await import('/src/lib/stores/preferences.ts');let prefs;const off=preferences.subscribe(v=>prefs=v);off();return prefs.timeline.onion;}),await onion.getAttribute('aria-pressed')==='true');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }
 console.log('PASS labeled 44px Onion Skin stays in view at 320/390/768px and 844/956/1024px landscape widths, works with hidden timeline, updates shared preference and pressed state');
 await page.setViewportSize({width:390,height:844});
 const expected=await page.evaluate(async()=>{
  const {editor}=await import('/src/lib/editor/editor.ts');const {prepareSequence}=await import('/src/lib/io/image-sequence.ts');const {placeSequence,editArtwork}=await import('/src/lib/editor/image-sequence.ts');
  const files=await Promise.all([1,2,10].map(async n=>new File([await(await fetch(`/examples/image-sequence/art${n}.png`)).blob()],`art${n}.png`,{type:'image/png'})));
  const c=document.createElement('canvas');c.width=48;c.height=64;c.getContext('2d').fillRect(0,0,48,64);files.push(new File([await new Promise(r=>c.toBlob(r,'image/jpeg',0.95))],'photo.jpg',{type:'image/jpeg'}));
  editor.newDoc(96,96,30);const prepared=await prepareSequence(files);const id=placeSequence(prepared.images,{artworkFps:12,sceneFps:30,fit:true});editArtwork(id,0,{kind:'hold',ticks:7});
  editor.commit('Fixture scene',doc=>{doc.name='Mobile original images';doc.layers[0].keyframes[0].label='Retained layer';});
  return JSON.parse(JSON.stringify(editor.doc));
 });
 const state=()=>page.evaluate(async()=>{const {editor}=await import('/src/lib/editor/editor.ts');return JSON.parse(JSON.stringify(editor.doc));});
 const downloading=page.waitForEvent('download');await page.getByRole('button',{name:'Save project',exact:true}).tap();const download=await downloading;
 assert.equal(download.suggestedFilename(),'Mobile original images.brainimate');await download.saveAs('/tmp/brainimate-2b-roundtrip.brainimate');
 const confirmation=page.getByRole('status').filter({hasText:'Download started: Mobile original images.brainimate.'});await confirmation.waitFor();assert.match(await confirmation.innerText(),/Check Downloads or Files to confirm it finished/);
 assert.ok((await confirmation.getByRole('button',{name:'Close',exact:true}).boundingBox()).height>=44);
 console.log('PASS project download names exact .brainimate file and shows readable, dismissible completion-check guidance');
 for(const [name,mimeType] of [['Mobile.brainimate','application/octet-stream'],['Mobile.ZIP','application/zip'],['Mobile.brainimate.zip','application/octet-stream']]){
  await page.evaluate(async()=>{const {createDocument}=await import('/src/lib/io/files.ts');createDocument(50,60,12);});
  const choosing=page.waitForEvent('filechooser');await page.getByRole('button',{name:'Open a file',exact:true}).tap();const chooser=await choosing;
  assert.equal((await chooser.element().getAttribute('accept'))??'','','legacy project picker must not disable custom extensions');
  await chooser.setFiles({name,mimeType,buffer:readFileSync('/tmp/brainimate-2b-roundtrip.brainimate')});
  await page.waitForFunction(async()=>{const {editor}=await import('/src/lib/editor/editor.ts');return editor.doc.name==='Mobile original images';});
  assert.deepEqual(await state(),expected);console.log('PASS unfiltered picker opens '+name+' with exact original PNG/JPEG bytes, dimensions, transforms, layers, holds and scene FPS');
 }
 await page.evaluate(async()=>{const {editor}=await import('/src/lib/editor/editor.ts');editor.commit('Keep this edit',d=>{d.bg='#112233';});});
 const beforeInvalid=await state();
 await page.getByRole('button',{name:'Open a file',exact:true}).tap();
 const choosingBad=page.waitForEvent('filechooser');await page.getByRole('button',{name:'Discard changes',exact:true}).tap();const bad=await choosingBad;
 await bad.setFiles({name:'Not-a-project.zip',mimeType:'application/zip',buffer:Buffer.from(zipSync({'readme.txt':strToU8('not a brainIMATE project')}))});
 await page.getByRole('alert').filter({hasText:'Could not open Not-a-project.zip'}).waitFor();assert.deepEqual(await state(),beforeInvalid);
 console.log('PASS unrelated ZIP is rejected with a visible error and current edits intact');
 while(await page.locator('.toast-container .close-btn').count())await page.locator('.toast-container .close-btn').last().click();
 await page.getByRole('button',{name:'Export',exact:true}).tap();const dialog=page.getByRole('dialog',{name:'Export',exact:true});await dialog.getByRole('combobox',{name:'Format',exact:true}).selectOption('svg');
 const exporting=page.waitForEvent('download');await dialog.getByRole('button',{name:'Export',exact:true}).tap();const exported=await exporting;
 assert.match(exported.suggestedFilename(),/\.svg$/);await page.getByRole('status').filter({hasText:'Download started:'}).waitFor();
 assert.match(await page.getByRole('status').filter({hasText:'Download started:'}).innerText(),/\.svg/);
 await page.screenshot({path:'/tmp/brainimate-2b-mobile-files.png'});
 console.log('PASS existing SVG export uses the same accurate browser-download confirmation; no page overflow');
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);console.log('PASS no browser errors or external requests. Native iPhone Safari picker/Downloads behavior still requires physical retest.');
}finally{await browser.close();}
