import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
// Existing developer Playwright only; the application adds no dependency.
const {chromium,devices}=await import(process.env.PLAYWRIGHT_MODULE??'playwright');
const base=process.env.BASE_URL??'http://127.0.0.1:3001';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE??'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
try{
 const ctx=await browser.newContext({...devices['iPhone 13'],acceptDownloads:true});
 await ctx.addInitScript(()=>{delete window.showOpenFilePicker;delete window.showSaveFilePicker;});
 const page=await ctx.newPage(),errors=[],external=[];page.on('pageerror',e=>errors.push(e.message));
 page.on('request',r=>{if(!r.url().startsWith(base)&&!r.url().startsWith(base.replace('http:','ws:'))&&!/^(data|blob):/.test(r.url()))external.push(r.url());});
 await page.goto(`${base}/editor`);await page.getByRole('dialog').waitFor();await page.getByRole('button',{name:'Close',exact:true}).click();
 await page.evaluate(async()=>{const {setGroup}=await import('/src/lib/stores/preferences.ts');setGroup('general',{autosave:false});});
 const state=()=>page.evaluate(async()=>{const {editor}=await import('/src/lib/editor/editor.ts');return JSON.parse(JSON.stringify(editor.doc));});
 const open=async()=>{await page.getByRole('button',{name:'Image sequence animation',exact:true}).click();await page.getByRole('button',{name:'Local in-betweens…',exact:true}).click();};
 const load=async(file)=>page.evaluate(async file=>{const {openFile}=await import('/src/lib/io/files.ts');if(!await openFile(new File([await(await fetch('/examples/'+file)).blob()],file)))throw Error('Fixture failed');},file);
 const number=async(name,value)=>{await page.getByRole('spinbutton',{name,exact:true}).click();await page.getByRole('textbox',{name,exact:true}).fill(String(value));await page.getByRole('textbox',{name,exact:true}).press('Enter');};
 await open();await page.getByRole('button',{name:'Open motion demo',exact:true}).click();
 await page.waitForFunction(async()=>{const {editor}=await import('/src/lib/editor/editor.ts');return editor.doc.name==='Rigid motion demo';});
 await open();const dialog=page.getByRole('dialog',{name:'Local in-betweens · Prototype',exact:true});
 await number('Adjacent pairs',2);await number('In-betweens per pair',3);const before=await state();
 await dialog.getByRole('button',{name:'Generate preview',exact:true}).click();
 assert.deepEqual(await state(),before);
 await dialog.getByRole('heading',{name:/Preview ready · 6 generated frames/}).waitFor({timeout:30000});
 assert.deepEqual(await state(),before);assert.equal(await dialog.getByRole('button',{name:'Apply result layer',exact:true}).isEnabled(),false);
 await dialog.getByRole('button',{name:'Next preview frame',exact:true}).click();
 const image=dialog.getByAltText('In-between preview step 2');assert.equal(await image.isVisible(),true);
 await dialog.getByRole('button',{name:'Play preview',exact:true}).click();await dialog.getByRole('button',{name:'Pause preview',exact:true}).click();
 for(const [width,height]of[[320,568],[390,844],[844,390],[956,440],[768,1024],[1440,900]]){await page.setViewportSize({width,height});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth));}
 await page.setViewportSize({width:390,height:844});await page.screenshot({path:'/tmp/brainimate-3-preview-mobile.png'});
 await dialog.getByRole('checkbox',{name:'I reviewed every generated frame for ghosting and shape changes.',exact:true}).check();await dialog.getByRole('button',{name:'Apply result layer',exact:true}).click();
 const result=await state();assert.equal(result.layers.length,2);assert.equal(result.layers[0].visible,false);assert.deepEqual({...result.layers[0],visible:true},before.layers[0]);assert.equal(result.fps,before.fps);
 assert.deepEqual(result.layers[1].keyframes.map(k=>k.frame),[0,1,2,3,4,5,6,7,8]);assert.equal(result.layers[1].length,12);
 for(const [id,asset]of Object.entries(before.assets))assert.deepEqual(result.assets[id],asset);
 await dialog.getByRole('button',{name:'Undo',exact:true}).click();assert.deepEqual(await state(),before);await dialog.getByRole('button',{name:'Redo',exact:true}).click();assert.deepEqual(await state(),result);
 console.log('PASS actual module-worker generation, two adjacent pairs/6 in-betweens, preview/playback/review guard, six viewports; atomic apply/undo/redo preserves original sequence/assets/times/FPS');
 await dialog.getByRole('button',{name:'View studio',exact:true}).click();
 const saving=page.waitForEvent('download');await page.getByRole('button',{name:'Save project',exact:true}).click();await(await saving).saveAs('/tmp/brainimate-3-result.brainimate');
 await page.evaluate(async()=>{const {createDocument}=await import('/src/lib/io/files.ts');createDocument(64,64,12);});
 const choosing=page.waitForEvent('filechooser');await page.getByRole('button',{name:'Open a file',exact:true}).click();await(await choosing).setFiles('/tmp/brainimate-3-result.brainimate');
 await page.waitForFunction(async()=>{const {editor}=await import('/src/lib/editor/editor.ts');return editor.doc.name==='Rigid motion demo';});assert.deepEqual(await state(),result);
 console.log('PASS source and generated PNGs, hidden original, complete layer/timing data and original bytes survive actual download/open round trip');
 await open();await dialog.getByRole('combobox',{name:'Result timing',exact:true}).selectOption('extend');
 await page.route('**/interpolation.worker.ts?*',async route=>{await new Promise(resolve=>setTimeout(resolve,1500));await route.continue().catch(()=>{});});
 const cancelBefore=await state();await dialog.getByRole('button',{name:'Generate preview',exact:true}).click();await dialog.getByRole('button',{name:'Cancel generation',exact:true}).click();
 await dialog.getByRole('status').filter({hasText:'Generation cancelled.'}).waitFor();await page.waitForTimeout(1700);assert.deepEqual(await state(),cancelBefore);assert.equal(await dialog.getByRole('heading',{name:/Preview ready/}).count(),0);
 await page.unroute('**/interpolation.worker.ts?*');console.log('PASS cancel during deferred worker startup is prompt and late completion cannot add frames/assets');
 await dialog.getByRole('button',{name:'View studio',exact:true}).click();await load('interpolation-expression.brainimate');await open();const rejectedBefore=await state();
 await dialog.getByRole('button',{name:'Generate preview',exact:true}).click();await dialog.getByRole('alert').filter({hasText:'do not align reliably'}).waitFor({timeout:30000});assert.deepEqual(await state(),rejectedBefore);
 await dialog.getByRole('combobox',{name:'Interpolation method',exact:true}).selectOption('dissolve');await dialog.getByRole('button',{name:'Generate preview',exact:true}).click();await dialog.getByRole('heading',{name:/Preview ready/}).waitFor({timeout:30000});
 await dialog.getByRole('button',{name:'Next preview frame',exact:true}).click();
 const ghost=await dialog.getByAltText('In-between preview step 2').evaluate(async img=>{await img.decode();const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d');ctx.drawImage(img,0,0);return {old:[...ctx.getImageData(48,77,1,1).data],fresh:[...ctx.getImageData(48,66,1,1).data],skin:[...ctx.getImageData(48,71,1,1).data]};});
 assert.ok(ghost.old[0]<ghost.skin[0]&&ghost.fresh[0]<ghost.skin[0]);await page.screenshot({path:'/tmp/brainimate-3-expression-ghosting.png'});
 console.log('PASS changed-expression stress case is rejected in Motion; Dissolve explicitly demonstrates duplicate-mouth ghosting '+JSON.stringify(ghost));
 const evidence=await page.evaluate(async()=>{
  const {parse}=await import('/src/lib/io/project.ts');const {preparePair,matchTranslation,blendIntermediate}=await import('/src/lib/anim/interpolation.ts');
  async function images(file){const doc=(await parse(await(await fetch('/examples/'+file)).blob())).doc;return await Promise.all(doc.layers[0].keyframes.slice(0,2).map(async k=>{const img=new Image();img.src=doc.assets[k.items[0].asset].data;await img.decode();const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d');ctx.drawImage(img,0,0);return{width:128,height:128,data:ctx.getImageData(0,0,128,128).data};}));}
  const motion=await images('interpolation-motion.brainimate'),expression=await images('interpolation-expression.brainimate'),p=preparePair(...motion),match=matchTranslation(p,0.25),aligned=blendIntermediate(p,0.5,match.dx,match.dy),dissolve=blendIntermediate(p,0.5),ep=preparePair(...expression),em=matchTranslation(ep,0.25),ghost=blendIntermediate(ep,0.5);
  const mse=(a,b)=>a.data.reduce((n,v,i)=>n+(v-b.data[i])**2,0)/a.data.length;
  const c=document.createElement('canvas');c.width=1024;c.height=620;const ctx=c.getContext('2d');ctx.fillStyle='#202124';ctx.fillRect(0,0,1024,620);ctx.fillStyle='white';ctx.font='16px sans-serif';ctx.fillText('Synthetic rigid motion: sources unchanged; no pose or identity reconstruction',12,22);
  const panels=[motion[0],aligned,motion[1],dissolve,expression[0],null,expression[1],ghost],labels=['Source A','Aligned midpoint','Source B','Dissolve: double exposure','Expression A','Motion: rejected','Expression B','Dissolve: duplicate mouth'];
  panels.forEach((f,i)=>{const x=(i%4)*256,y=Math.floor(i/4)*290+45;ctx.fillStyle='white';ctx.fillText(labels[i],x+8,y);if(f){const b=document.createElement('canvas');b.width=b.height=128;b.getContext('2d').putImageData(new ImageData(f.data,128,128),0,0);ctx.imageSmoothingEnabled=false;ctx.drawImage(b,x+8,y+12,240,240);}else{ctx.fillStyle='#bb3333';ctx.fillRect(x+8,y+12,240,240);ctx.fillStyle='white';ctx.fillText('No motion result applied',x+20,y+130);}});
  return {png:c.toDataURL('image/png').split(',')[1],metrics:{motion:match,expression:em,alignedMSE:mse(aligned,expression[0]),dissolveMSE:mse(dissolve,expression[0])}};
 });
 assert.equal(evidence.metrics.alignedMSE,0);assert.ok(evidence.metrics.dissolveMSE>0);writeFileSync('/tmp/brainimate-3-quality.png',Buffer.from(evidence.png,'base64'));writeFileSync('/tmp/brainimate-3-quality.json',JSON.stringify(evidence.metrics,null,2));console.log('QUALITY '+JSON.stringify(evidence.metrics));

 await dialog.getByRole('button',{name:'View studio',exact:true}).click();await load('interpolation-motion.brainimate');
 await page.evaluate(async()=>{const {applyDocSettings}=await import('/src/lib/editor/document.ts');applyDocSettings({name:'512px quality fixture',width:512,height:512,fps:24,bg:'#ffffff',scaleContent:true});});
 await open();await dialog.getByRole('combobox',{name:'Generated detail',exact:true}).selectOption('512');const start=performance.now();await dialog.getByRole('button',{name:'Generate preview',exact:true}).click();await dialog.getByRole('heading',{name:/Preview ready · 1 generated frames · 512 × 512/}).waitFor({timeout:30000});
 console.log('PASS 512px worker preview (observed browser wall time '+Math.round(performance.now()-start)+'ms; not an iPhone benchmark)');
 const stale=await state();await page.evaluate(async()=>{const {editor}=await import('/src/lib/editor/editor.ts');editor.commit('Newer edit',d=>{d.name='Keep this newer edit';});});
 await dialog.getByRole('checkbox',{name:'I reviewed every generated frame for ghosting and shape changes.',exact:true}).check();assert.equal(await dialog.getByRole('button',{name:'Apply result layer',exact:true}).isEnabled(),false);assert.equal((await state()).name,'Keep this newer edit');assert.deepEqual((await state()).layers,stale.layers);
 console.log('PASS newer document edits invalidate apply; no stale result overwrites work');
 await page.evaluate(async()=>{const {editor}=await import('/src/lib/editor/editor.ts');const {bytesDataUrl,dataUrlBytes}=await import('/src/lib/io/project.ts');editor.commit('Corrupt-source fixture',d=>{const asset=Object.values(d.assets)[0];asset.data=bytesDataUrl(dataUrlBytes(asset.data).bytes.slice(0,24),'image/png');});});const damaged=await state();
 await dialog.getByRole('button',{name:'Generate preview',exact:true}).click();await dialog.getByRole('alert').filter({hasText:/decoded/}).waitFor();assert.deepEqual(await state(),damaged);console.log('PASS undecodable source pixels produce an error, never a silently blank generated result');

 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);console.log('PASS no browser errors or external requests. Physical iPhone/Safari quality/performance remain unverified.');
}finally{await browser.close();}
