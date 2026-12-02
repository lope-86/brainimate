import assert from 'node:assert/strict';
import { readFileSync,writeFileSync } from 'node:fs';
const {chromium,devices}=await import(process.env.PLAYWRIGHT_MODULE??'playwright');
const base=process.env.BASE_URL??'http://127.0.0.1:3001';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE??'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
try{
 const ctx=await browser.newContext({...devices['iPhone 13'],acceptDownloads:true});
 await ctx.addInitScript(()=>{delete window.showSaveFilePicker;delete window.showOpenFilePicker;});
 const page=await ctx.newPage(),errors=[],external=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(!r.url().startsWith(base)&&!r.url().startsWith(base.replace('http:','ws:'))&&!/^(data|blob):/.test(r.url()))external.push(r.url());});
 await page.goto(`${base}/editor`);await page.getByRole('dialog').waitFor();await page.getByRole('button',{name:'Close',exact:true}).click();
 await page.evaluate(async()=>{const {setGroup}=await import('/src/lib/stores/preferences.ts');setGroup('general',{autosave:false});});
 const state=()=>page.evaluate(async()=>{const {editor}=await import('/src/lib/editor/editor.ts');return JSON.parse(JSON.stringify(editor.doc));});
 const open=async()=>{await page.getByRole('button',{name:'Image sequence animation',exact:true}).click();await page.getByRole('button',{name:'Local in-betweens…',exact:true}).click();};
 await open();await page.getByRole('button',{name:'Open limb motion demo',exact:true}).click();await page.waitForFunction(()=>document.title.includes('Limb motion demo'));
 await open();const d=page.getByRole('dialog',{name:'Local in-betweens · Prototype',exact:true}),before=await state();
 await d.getByRole('button',{name:'Generate preview',exact:true}).click();await d.getByRole('alert').filter({hasText:'do not align reliably'}).waitFor({timeout:30000});assert.deepEqual(await state(),before);
 await d.getByRole('combobox',{name:'Interpolation method',exact:true}).selectOption('flow');
 await d.getByRole('spinbutton',{name:'In-betweens per pair',exact:true}).click();await d.getByRole('textbox',{name:'In-betweens per pair',exact:true}).fill('3');await d.getByRole('textbox',{name:'In-betweens per pair',exact:true}).press('Enter');
 await d.getByRole('button',{name:'Generate preview',exact:true}).click();await d.getByRole('heading',{name:/Preview ready · 3 generated frames/}).waitFor({timeout:30000});
 assert.deepEqual(await state(),before);assert.equal(await d.getByRole('button',{name:'Apply result layer',exact:true}).isEnabled(),false);
 await d.getByRole('button',{name:'Next preview frame',exact:true}).click();await d.getByRole('button',{name:'Next preview frame',exact:true}).click();
 const resultSrc=await d.getByAltText('In-between preview step 3').getAttribute('src');
 const quality=await page.evaluate(async src=>{
  const load=async url=>{const img=new Image();img.src=url;await img.decode();const c=document.createElement('canvas');c.width=c.height=96;c.getContext('2d').drawImage(img,0,0);return {width:96,height:96,data:c.getContext('2d').getImageData(0,0,96,96).data};};
  const [a,b,truth,mid]=await Promise.all(['/examples/pose/a.png','/examples/pose/b.png','/examples/pose/mid.png',src].map(load));
  const {preparePair,blendIntermediate}=await import('/src/lib/anim/interpolation.ts');const dissolve=blendIntermediate(preparePair(a,b),.5);
  const mse=p=>p.data.reduce((n,v,i)=>n+(v-truth.data[i])**2,0)/p.data.length;
  let faceChanged=0;for(let y=9;y<=34;y++)for(let x=34;x<=62;x++)for(let c=0;c<4;c++)if(a.data[(y*96+x)*4+c]!==mid.data[(y*96+x)*4+c])faceChanged++;
  const canvas=document.createElement('canvas');canvas.width=1000;canvas.height=330;const g=canvas.getContext('2d');g.fillStyle='#202124';g.fillRect(0,0,1000,330);g.font='16px sans-serif';g.fillStyle='#fff';g.fillText('Synthetic joined-arm pose change: cloud Chromium, not physical iPhone evidence',12,24);
  for(const [i,p,label]of [[0,a,'Source A'],[1,mid,'Local flow midpoint'],[2,truth,'Independent midpoint truth'],[3,dissolve,'Dissolve: double exposure']]){
   g.fillText(label,12+i*250,54);const c=document.createElement('canvas');c.width=c.height=96;c.getContext('2d').putImageData(new ImageData(p.data,96,96),0,0);g.imageSmoothingEnabled=false;g.drawImage(c,12+i*250,70,234,234);
  }
  return {flowMSE:mse(mid),dissolveMSE:mse(dissolve),faceChanged,png:canvas.toDataURL('image/png')};
 },resultSrc);
 assert.ok(quality.flowMSE<quality.dissolveMSE*.25);assert.equal(quality.faceChanged,0);
 writeFileSync('/tmp/brainimate-3b-quality.png',Buffer.from(quality.png.split(',')[1],'base64'));delete quality.png;writeFileSync('/tmp/brainimate-3b-quality.json',JSON.stringify(quality,null,2)+'\n');
 console.log('PASS actual worker: rigid alignment rejects pose change; strict local pose flow generates 3 frames, review guard, unchanged document until Apply; synthetic quality',JSON.stringify(quality));
 await d.getByRole('combobox',{name:'Local matching',exact:true}).selectOption('balanced');assert.equal(await d.getByRole('button',{name:'Apply result layer',exact:true}).isEnabled(),false);await d.getByRole('status').filter({hasText:'settings changed'}).waitFor();
 await d.getByRole('button',{name:'Generate preview',exact:true}).click();await d.getByRole('heading',{name:/Preview ready · 3 generated frames/}).waitFor({timeout:30000});
 await d.getByRole('combobox',{name:'Playback speed',exact:true}).selectOption('0.5');
 await d.getByRole('button',{name:'Play preview',exact:true}).click();await d.getByRole('button',{name:'Pause preview',exact:true}).click();assert.deepEqual(await state(),before);
 for(const [width,height]of[[320,568],[390,844],[844,390],[956,440],[768,1024],[1440,900]]){
  await page.setViewportSize({width,height});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.ok(await d.evaluate(el=>el.scrollWidth<=el.clientWidth));
  for(const name of ['Generate preview','View studio']){const box=await d.getByRole('button',{name,exact:true}).boundingBox();assert.ok(box&&box.height>=44&&box.y>=0&&box.y+box.height<=height,`${name} visible at ${width}x${height}`);}
  const close=await d.getByRole('button',{name:'Close',exact:true}).boundingBox();assert.ok(close.width>=44&&close.height>=44);
 }
 await page.setViewportSize({width:390,height:844});
 // Real touch drag beginning on a numeric field must scroll, not scrub its value.
 const field=d.getByRole('spinbutton',{name:'Adjacent pairs',exact:true});await field.scrollIntoViewIfNeeded();
 const box=await field.boundingBox(),session=await ctx.newCDPSession(page);
 await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});
 for(let n=1;n<=6;n++)await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:box.x+box.width/2+20,y:box.y+box.height/2-n*20}]});
 await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 assert.equal(await field.getAttribute('aria-valuenow'),'1');assert.ok(await d.locator('.dialog-body').evaluate(el=>el.scrollTop)>0);
 await d.getByRole('checkbox').check();await d.getByRole('button',{name:'Apply result layer',exact:true}).click();
 const applied=await state();assert.equal(applied.layers.length,2);assert.equal(applied.layers[0].visible,false);assert.deepEqual({...applied.layers[0],visible:true},before.layers[0]);assert.equal(applied.fps,before.fps);assert.deepEqual(applied.layers[1].keyframes.map(k=>k.frame),[0,1,2,3,4]);assert.equal(applied.layers[1].length,8);
 for(const [id,asset]of Object.entries(before.assets))assert.deepEqual(applied.assets[id],asset);
 await d.getByRole('button',{name:'Undo',exact:true}).click();assert.deepEqual(await state(),before);await d.getByRole('button',{name:'Redo',exact:true}).click();assert.deepEqual(await state(),applied);
 await page.screenshot({path:'/tmp/brainimate-3b-mobile.png'});await d.getByRole('button',{name:'View studio',exact:true}).click();
 await page.getByRole('button',{name:'Image sequence animation',exact:true}).click();const seq=page.getByRole('dialog',{name:'Image sequence animation',exact:true});
 await seq.getByRole('combobox',{name:'Playback speed',exact:true}).selectOption('2');assert.deepEqual(await state(),applied);
 await seq.getByRole('button',{name:'Play sequence',exact:true}).click();await seq.getByRole('button',{name:'Pause sequence',exact:true}).click();await seq.getByRole('button',{name:'Preview scene',exact:true}).click();
 await page.getByRole('combobox',{name:'Playback speed',exact:true}).selectOption('1');assert.deepEqual(await state(),applied);
 const saving=page.waitForEvent('download');await page.getByRole('button',{name:'Save project',exact:true}).click();await(await saving).saveAs('/tmp/brainimate-3b-roundtrip.brainimate');
 await page.evaluate(async()=>{const {createDocument}=await import('/src/lib/io/files.ts');createDocument(64,64,24);});
 const opening=page.waitForEvent('filechooser');await page.getByRole('button',{name:'Open a file',exact:true}).click();await(await opening).setFiles({name:'Advanced.zip',mimeType:'application/zip',buffer:readFileSync('/tmp/brainimate-3b-roundtrip.brainimate')});
 await page.waitForFunction(()=>document.title.includes('Limb motion demo'));assert.deepEqual(await state(),applied);
 await open();await d.getByRole('combobox',{name:'Interpolation method',exact:true}).selectOption('flow');await d.getByRole('combobox',{name:'Local matching',exact:true}).selectOption('balanced');
 await d.getByRole('combobox',{name:'Result timing',exact:true}).selectOption('extend');
 const cancelBefore=await state();await page.route('**/interpolation.worker.ts?*',async route=>{await new Promise(r=>setTimeout(r,1200));await route.continue().catch(()=>{});});
 await d.getByRole('button',{name:'Generate preview',exact:true}).click();await d.getByRole('button',{name:'Cancel generation',exact:true}).click();await d.getByRole('status').filter({hasText:'Generation cancelled'}).waitFor();await page.waitForTimeout(1500);assert.deepEqual(await state(),cancelBefore);
 await page.unroute('**/interpolation.worker.ts?*');await d.getByRole('button',{name:'View studio',exact:true}).click();
 await page.evaluate(async()=>{
  const {openFile}=await import('/src/lib/io/files.ts');await openFile(new File([await(await fetch('/examples/interpolation-pose.brainimate')).blob()],'Pose.brainimate'));
  const {applyDocSettings}=await import('/src/lib/editor/document.ts');applyDocSettings({name:'Large pose fixture',width:768,height:768,fps:24,bg:'#ffffff',scaleContent:true});
 });
 await open();await d.getByRole('combobox',{name:'Interpolation method',exact:true}).selectOption('flow');await d.getByRole('combobox',{name:'Local matching',exact:true}).selectOption('balanced');await d.getByRole('combobox',{name:'Generated detail',exact:true}).selectOption('512');
 const largeBefore=await state(),started=Date.now();await d.getByRole('button',{name:'Generate preview',exact:true}).click();await d.getByRole('heading',{name:/Preview ready · 1 generated frames · 512 × 512/}).waitFor({timeout:30000});assert.deepEqual(await state(),largeBefore);
 console.log(`PASS 512px working output with bounded 128px matching; ${Date.now()-started}ms cloud Chromium wall time, not an iPhone benchmark`);
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 console.log('PASS speed controls preserve FPS/timing/doc; six viewport layouts, always-visible 44px footer/close targets, actual touch scrolling on numeric field without edits; atomic apply/Undo/Redo; exact source/generated/project ZIP round trip; advanced worker cancellation has no late edits; no page errors or external requests. Physical Phase 3B iPhone quality/performance remain NOT TESTED.');
}finally{await browser.close();}
