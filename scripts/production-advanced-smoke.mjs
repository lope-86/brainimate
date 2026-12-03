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
 let d=await open();await d.getByRole('button',{name:'Open limb motion demo',exact:true}).tap();
 await page.getByRole('button',{name:'Save project',exact:true}).waitFor();
 // Wait for the example fetch/document replacement before opening its sequence.
 await page.waitForFunction(()=>document.title.includes('Limb motion'));
 d=await open();await d.getByRole('combobox',{name:'Interpolation method',exact:true}).selectOption('flow');await d.getByRole('button',{name:'Generate preview',exact:true}).tap();
 await d.getByRole('heading',{name:/Preview ready/}).waitFor({timeout:30000});
 assert.ok(await d.getByRole('button',{name:'Apply result layer',exact:true}).isDisabled());
 await d.getByRole('combobox',{name:'Playback speed',exact:true}).selectOption('0.5');await d.getByRole('button',{name:'Play preview',exact:true}).tap();await d.getByRole('button',{name:'Pause preview',exact:true}).tap();
 await d.getByRole('checkbox').check();await d.getByRole('button',{name:'Apply result layer',exact:true}).tap();
 await d.getByRole('status').filter({hasText:'Applied a new result layer'}).waitFor();
 await d.getByRole('button',{name:'Undo',exact:true}).tap();await d.getByRole('button',{name:'Redo',exact:true}).tap();
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await page.screenshot({path:'/tmp/brainimate-3b-production-mobile.png'});
 await d.getByRole('button',{name:'View studio',exact:true}).tap();
 const saving=page.waitForEvent('download');await page.getByRole('button',{name:'Save project',exact:true}).tap();
 await(await saving).saveAs('/tmp/brainimate-3b-production.brainimate');
 const zip=unzipSync(readFileSync('/tmp/brainimate-3b-production.brainimate'));
 const doc=JSON.parse(new TextDecoder().decode(zip['document.json']));
 assert.equal(doc.layers.length,2);assert.equal(doc.layers[0].visible,false);assert.equal(doc.layers[1].visible,true);
 assert.deepEqual(doc.layers[1].keyframes.map(k=>k.frame),[0,2,4]);assert.equal(doc.layers[1].length,8);assert.equal(doc.fps,24);
 assert.equal(Object.keys(doc.assets).length,3);
 const originalZip=unzipSync(readFileSync('static/examples/interpolation-pose.brainimate'));
 const original=JSON.parse(new TextDecoder().decode(originalZip['document.json']));
 assert.deepEqual({...doc.layers[0],visible:true},original.layers[0]);
 for(const asset of Object.values(original.assets)) assert.deepEqual(zip[asset.data],originalZip[asset.data]);
 const chooser=page.waitForEvent('filechooser');await page.getByRole('button',{name:'Open a file',exact:true}).tap();
 await(await chooser).setFiles({name:'Phase3B.zip',mimeType:'application/zip',buffer:readFileSync('/tmp/brainimate-3b-production.brainimate')});
 await page.getByRole('status').filter({hasText:'Opened Limb motion demo'}).waitFor();
 assert.ok(await page.getByRole('button',{name:'Onion Skin',exact:true}).isVisible());
 await page.getByRole('button',{name:'Export',exact:true}).tap();
 const formats=await page.getByRole('combobox',{name:'Format',exact:true}).locator('option').allTextContents();
 assert.ok(formats.some(f=>/MP4/i.test(f)));assert.ok(formats.some(f=>/WebM/i.test(f)));
 const videos={};
 for(const format of ['mp4','webm']){
  if(format==='webm')await page.getByRole('button',{name:'Export',exact:true}).tap();
  const exporter=page.getByRole('dialog',{name:'Export',exact:true});
  await exporter.getByRole('combobox',{name:'Format',exact:true}).selectOption(format);
  const download=page.waitForEvent('download');await exporter.getByRole('button',{name:'Export',exact:true}).tap();
  const file=`/tmp/brainimate-3b-production.${format}`;await(await download).saveAs(file);
  const bytes=readFileSync(file);assert.ok(bytes.length>500);
  videos[format]=await page.evaluate(async({data,mime})=>{
   const v=document.createElement('video');v.muted=true;v.src=`data:${mime};base64,${data}`;
   await new Promise((resolve,reject)=>{v.onloadeddata=resolve;v.onerror=()=>reject(Error('Video could not decode'));});
   const c=document.createElement('canvas');c.width=v.videoWidth;c.height=v.videoHeight;const g=c.getContext('2d');
   // seeked may fire before the decoded frame reaches the compositor.
   v.playsInline=true;v.playbackRate=.1;v.style.cssText='position:fixed;left:0;top:0;width:96px;height:96px;pointer-events:none';document.body.appendChild(v);const sampleTimes=[];
   const frame=t=>new Promise((resolve,reject)=>{let settled=false,id;const timer=setTimeout(()=>{settled=true;v.pause();if(id)v.cancelVideoFrameCallback(id);reject(Error('Timed out waiting for a presented frame'));},10000);const next=()=>{id=v.requestVideoFrameCallback((_,meta)=>{if(settled)return;if(v.seeking||Math.abs(meta.mediaTime-t)>1/24+.004){next();return;}settled=true;clearTimeout(timer);v.pause();sampleTimes.push({target:t,actual:meta.mediaTime});g.drawImage(v,0,0);resolve(g.getImageData(0,0,c.width,c.height).data);});};v.pause();next();v.currentTime=t;v.play().catch(reject);});
   const first=await frame(.01),mid=await frame(.1);let changed=0;
   for(let i=0;i<first.length;i++)if(Math.abs(first[i]-mid[i])>20)changed++;
   v.remove();return {duration:v.duration,width:v.videoWidth,height:v.videoHeight,changed,sampleTimes};
  },{data:bytes.toString('base64'),mime:format==='mp4'?'video/mp4':'video/webm'});
  assert.equal(videos[format].width,96);assert.equal(videos[format].height,96);assert.ok(Math.abs(videos[format].duration-8/24)<.03);assert.ok(videos[format].changed>100);
 }
 for(const path of ['/licenses/','/licenses/packages.json','/licenses/mediabunny-1.61.3-source.zip','/examples/interpolation-pose.brainimate','/examples/interpolation-expression.brainimate']) assert.equal((await ctx.request.get(`${base}${path}`)).status(),200,path);
 assert.ok(workers.some(url=>/interpolation\.worker.*\.js/.test(url)),'Compiled module worker started');
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 console.log('PASS compiled production local pose flow, preview speed, review/apply/history, exact original assets/timing/FPS and generated PNG download/ZIP reopen, mobile controls and license/demo endpoints; actual MP4/WebM generated-frame playback at unchanged export rate',JSON.stringify(videos));
 console.log('PASS no browser errors or external requests. Not a physical iPhone/Safari acceptance result.');
} finally {await browser.close();}
