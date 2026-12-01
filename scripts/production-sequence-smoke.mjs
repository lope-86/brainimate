import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
// Against the static production preview; no development module imports or added dependencies.
const {chromium,devices}=await import(process.env.PLAYWRIGHT_MODULE??'playwright');
const base=process.env.BASE_URL??'http://127.0.0.1:3000';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE??'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
try {
 const ctx=await browser.newContext({...devices['iPhone 13'],acceptDownloads:true});
 await ctx.addInitScript(()=>{delete crypto.randomUUID;delete window.showSaveFilePicker;delete window.showOpenFilePicker;});
 const page=await ctx.newPage(),errors=[],external=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(!r.url().startsWith(base)&&!/^(data|blob):/.test(r.url()))external.push(r.url());});
 const response=await page.goto(`${base}/editor`);assert.equal(response.status(),200);
 await page.getByRole('dialog').waitFor();await page.getByRole('button',{name:'Close',exact:true}).click();
 const exportX=await page.getByRole('button',{name:'Export',exact:true}).evaluate(el=>el.getBoundingClientRect().right);
 assert.ok(exportX<=390,'Export remains in the initial mobile toolbar viewport');
 await page.getByRole('button',{name:'Image sequence animation',exact:true}).tap();
 const dialog=page.getByRole('dialog',{name:'Image sequence animation',exact:true});await dialog.waitFor();
 const chooser=page.waitForEvent('filechooser');await dialog.getByRole('button',{name:'Choose images',exact:true}).tap();
 await(await chooser).setFiles([10,1,2].map(n=>({name:`art${n}.png`,mimeType:'image/png',buffer:readFileSync(`static/examples/image-sequence/art${n}.png`)})));
 await dialog.getByRole('button',{name:'Place 3 images on timeline',exact:true}).waitFor();
 assert.equal(await dialog.getByRole('combobox',{name:'Artwork FPS',exact:true}).inputValue(),'12');
 await dialog.getByRole('button',{name:'Place 3 images on timeline',exact:true}).tap();
 assert.match(await dialog.getByRole('heading',{name:/Image sequence: 3 artwork frames/}).innerText(),/0\.25 seconds/);
 const names=await dialog.getByRole('list',{name:'Placed artwork'}).locator('.name').allTextContents();
 assert.match(names[0],/art1.png/);assert.match(names[1],/art2.png/);assert.match(names[2],/art10.png/);
 for(const name of ['Hold for artwork 1','Hold for artwork 2','Hold for artwork 3'])assert.equal(await dialog.getByRole('spinbutton',{name,exact:true}).getAttribute('aria-valuenow'),'2');
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await page.screenshot({path:'/tmp/brainimate-2a-production-mobile.png'});
 await dialog.getByRole('button',{name:'Preview scene',exact:true}).tap();
 await page.getByRole('button',{name:'Export',exact:true}).tap();
 const formats=await page.getByRole('combobox',{name:'Format',exact:true}).locator('option').allTextContents();assert.ok(formats.some(f=>/MP4/i.test(f)));assert.ok(formats.some(f=>/WebM/i.test(f)));
 for(const path of ['/licenses/','/licenses/packages.json','/licenses/bundled-packages.json','/licenses/mediabunny-1.61.3-source.zip','/examples/image-sequence.zip'])assert.equal((await ctx.request.get(`${base}${path}`)).status(),200,path);
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 console.log('PASS static production /editor opens without an app authentication screen; sequence PNG import/order/holds at 12 artwork FPS; existing export formats reachable; license/source/fixture endpoints 200; mobile toolbar/overflow; no randomUUID requirement, browser errors or external requests. This local HTTP check does not establish anonymous hosted HTTPS or physical Safari acceptance.');
} finally {await browser.close();}
