import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { unzipSync } from 'fflate';
// Compiled static application only: no Vite development imports or new dependencies.
const {chromium,devices}=await import(process.env.PLAYWRIGHT_MODULE??'playwright');
const base=process.env.BASE_URL??'http://127.0.0.1:3005';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE??'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
try {
 const ctx=await browser.newContext({...devices['iPhone 13'],acceptDownloads:true});
 await ctx.addInitScript(()=>{delete crypto.randomUUID;delete window.showSaveFilePicker;delete window.showOpenFilePicker;});
 const page=await ctx.newPage(),errors=[],external=[],workers=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('request',r=>{if(!r.url().startsWith(base)&&!/^(data|blob):/.test(r.url()))external.push(r.url());});
 page.on('worker',w=>workers.push(w.url()));
 assert.equal((await page.goto(`${base}/editor`)).status(),200);
 await page.getByRole('dialog').waitFor();await page.getByRole('button',{name:'Close',exact:true}).click();
 const open=async()=>{
  await page.getByRole('button',{name:'Image sequence animation',exact:true}).tap();
  await page.getByRole('button',{name:'Local in-betweens…',exact:true}).tap();
  return page.getByRole('dialog',{name:'Local in-betweens · Prototype',exact:true});
 };
 let d=await open();await d.getByRole('button',{name:'Open motion demo',exact:true}).tap();
 await page.getByRole('button',{name:'Save project',exact:true}).waitFor();
 // Wait for the example fetch/document replacement before opening its sequence.
 await page.waitForFunction(()=>document.title.includes('Rigid motion'));
 d=await open();await d.getByRole('button',{name:'Generate preview',exact:true}).tap();
 await d.getByRole('heading',{name:/Preview ready/}).waitFor({timeout:30000});
 assert.ok(await d.getByRole('button',{name:'Apply result layer',exact:true}).isDisabled());
 await d.getByRole('button',{name:'Play preview',exact:true}).tap();await d.getByRole('button',{name:'Pause preview',exact:true}).tap();
 await d.getByRole('checkbox').check();await d.getByRole('button',{name:'Apply result layer',exact:true}).tap();
 await d.getByRole('status').filter({hasText:'Applied a new result layer'}).waitFor();
 await d.getByRole('button',{name:'Undo',exact:true}).tap();await d.getByRole('button',{name:'Redo',exact:true}).tap();
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await page.screenshot({path:'/tmp/brainimate-3-production-mobile.png'});
 await d.getByRole('button',{name:'View studio',exact:true}).tap();
 const saving=page.waitForEvent('download');await page.getByRole('button',{name:'Save project',exact:true}).tap();
 await(await saving).saveAs('/tmp/brainimate-3-production.brainimate');
 const zip=unzipSync(readFileSync('/tmp/brainimate-3-production.brainimate'));
 const doc=JSON.parse(new TextDecoder().decode(zip['document.json']));
 assert.equal(doc.layers.length,2);assert.equal(doc.layers[0].visible,false);assert.equal(doc.layers[1].visible,true);
 assert.deepEqual(doc.layers[1].keyframes.map(k=>k.frame),[0,2,4,8]);assert.equal(doc.layers[1].length,12);assert.equal(doc.fps,24);
 assert.equal(Object.keys(doc.assets).length,4);
 const originalZip=unzipSync(readFileSync('static/examples/interpolation-motion.brainimate'));
 const original=JSON.parse(new TextDecoder().decode(originalZip['document.json']));
 assert.deepEqual({...doc.layers[0],visible:true},original.layers[0]);
 for(const asset of Object.values(original.assets)) assert.deepEqual(zip[asset.data],originalZip[asset.data]);
 const chooser=page.waitForEvent('filechooser');await page.getByRole('button',{name:'Open a file',exact:true}).tap();
 await(await chooser).setFiles({name:'Phase3.zip',mimeType:'application/zip',buffer:readFileSync('/tmp/brainimate-3-production.brainimate')});
 await page.getByRole('status').filter({hasText:'Opened Rigid motion demo'}).waitFor();
 assert.ok(await page.getByRole('button',{name:'Onion Skin',exact:true}).isVisible());
 await page.getByRole('button',{name:'Export',exact:true}).tap();
 const formats=await page.getByRole('combobox',{name:'Format',exact:true}).locator('option').allTextContents();
 assert.ok(formats.some(f=>/MP4/i.test(f)));assert.ok(formats.some(f=>/WebM/i.test(f)));
 for(const path of ['/licenses/','/licenses/packages.json','/licenses/mediabunny-1.61.3-source.zip','/examples/interpolation-motion.brainimate','/examples/interpolation-expression.brainimate']) assert.equal((await ctx.request.get(`${base}${path}`)).status(),200,path);
 assert.ok(workers.some(url=>/interpolation\.worker.*\.js/.test(url)),'Compiled module worker started');
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 console.log('PASS static production: animation studio and compiled local worker; generated/reviewed/applied result; atomic Undo/Redo; downloaded project has originals, generated PNG, timing/FPS and layers; direct ZIP reopen, mobile overflow/Onion Skin, existing export formats and license/demo endpoints; no browser errors or external requests. Not a physical iPhone/Safari acceptance result.');
} finally {await browser.close();}
