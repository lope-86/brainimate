import assert from 'node:assert/strict';
// optional developer check; uses an existing Playwright installation, no application dependency
const { chromium, devices } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const baseURL = process.env.BASE_URL ?? 'http://127.0.0.1:3000';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE ?? '/usr/bin/chromium',headless:true,args:['--no-sandbox']});
try {
 const ctx=await browser.newContext({...devices['iPhone 13'],acceptDownloads:true});
 const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(`${baseURL}/editor`);await page.getByRole('dialog').waitFor();await page.getByRole('button',{name:'Close',exact:true}).click();
 await page.evaluate(async()=>{const {setGroup}=await import('/src/lib/stores/preferences.ts');setGroup('general',{autosave:false});});
 await page.getByRole('button',{name:'Timeline',exact:true}).tap();
 const pencil=page.getByRole('button',{name:'Pencil',exact:true});await pencil.scrollIntoViewIfNeeded();await pencil.tap();
 const cdp=await ctx.newCDPSession(page);const box=await page.locator('.stage canvas.overlay').boundingBox();
 const a={x:box.x+100,y:box.y+110,id:1},b={x:box.x+200,y:box.y+110,id:2};
 const state=()=>page.evaluate(async()=>{const {editor}=await import('/src/lib/editor/editor.ts');const get=(store)=>{let value;const off=store.subscribe(v=>value=v);off();return value;};const {view}=await import('/src/lib/stores/app.ts');return {items:editor.layerItems(editor.activeLayer()).length,doc:JSON.stringify(editor.doc),view:get(view)};});
 const initial=await state();
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[a]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...a,x:a.x+5}]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...a,x:a.x+5},b]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...a,x:a.x-30,y:a.y+20},{...b,x:b.x+60,y:b.y+20}]});
 const zoomed=await state();assert.equal(zoomed.items,initial.items);assert.ok(zoomed.view.zoom>initial.view.zoom*1.5);
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[{...b,x:b.x+60,y:b.y+20}]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...b,x:b.x+70,y:b.y+40}]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 assert.equal((await state()).items,initial.items);console.log('PASS two-finger pan/pinch cancels in-progress pencil; remaining finger cannot draw');
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[a]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...a,x:a.x+45,y:a.y+10}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});assert.equal((await state()).items,initial.items+1);console.log('PASS fresh single-finger stroke after navigation');
 for(const name of ['Pen','Bone','Paint bucket']) {
  const t=page.getByRole('button',{name,exact:true});if(!await t.count())continue;await t.scrollIntoViewIfNeeded();await t.tap();const before=await state();
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[a]});await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[a,b]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...a,x:a.x+10},{...b,x:b.x+20}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});assert.equal((await state()).doc,before.doc);console.log('PASS navigation with '+name+' creates no item');
 }
 await page.getByRole('button',{name:'Timeline',exact:true}).tap();
 assert.equal(await page.locator('.layers .row').first().evaluate(e=>e.getBoundingClientRect().height),44);
 const timeline=page.locator('.timeline .body > .grid');const grid=await timeline.boundingBox();const ta={x:grid.x+80,y:grid.y+20,id:1};
 const timelineState=()=>page.evaluate(async()=>{const {editor}=await import('/src/lib/editor/editor.ts');const get=(store)=>{let value;const off=store.subscribe(v=>value=v);off();return value;};const {timelineView}=await import('/src/lib/stores/app.ts');return {doc:JSON.stringify(editor.doc),scroll:get(timelineView).scrollX};});
 const beforePan=await timelineState();await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[ta]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...ta,x:ta.x-60}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});const afterPan=await timelineState();assert.equal(afterPan.doc,beforePan.doc);assert.ok(afterPan.scroll>beforePan.scroll);console.log('PASS timeline touch scroll,44px aligned rows, no keyframe mutations');
 await page.getByRole('button',{name:'Enable frame editing',exact:true}).scrollIntoViewIfNeeded();await page.getByRole('button',{name:'Enable frame editing',exact:true}).tap();await page.waitForTimeout(400);assert.equal(await page.locator('.touch-mode').getAttribute('aria-pressed'),'true');console.log('PASS explicit frame-edit mode');
 await page.evaluate(async()=>{const {timelineView}=await import('/src/lib/stores/app.ts');timelineView.update(v=>({...v,scrollX:0}));});
 const original=await timelineState();const firstCell={x:grid.x+5,y:grid.y+20,id:1};
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[firstCell]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...firstCell,x:firstCell.x+40}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});assert.equal((await timelineState()).doc,original.doc);console.log('PASS cancelled frame drag does not move keyframes');
 await page.evaluate(async()=>{const {editor}=await import('/src/lib/editor/editor.ts');const {beginRecoverySession,takeSnapshot,recoveryPoint,clearAutosave,findAutosave}=await import('/src/lib/io/autosave.ts');const {parse}=await import('/src/lib/io/project.ts');beginRecoverySession();for(let i=0;i<20;i++){editor.commit('Old edit',d=>{d.bg='#112233';});await takeSnapshot();const point=recoveryPoint();const cleanup=clearAutosave(point);editor.commit('New edit',d=>{d.bg='#445566';});const fresh=await takeSnapshot();await cleanup;const found=await findAutosave();if(found?.id!==fresh?.id)throw new Error('Fresh recovery lost');if((await parse(found.blob)).doc.bg!=='#445566')throw new Error('Wrong recovery payload');}});console.log('PASS20realIndexedDB cleanup/snapshot races preserve latest payload');
 await page.evaluate(async()=>{const {recoveryPoint}=await import('/src/lib/io/autosave.ts');globalThis.cleanupPoint=recoveryPoint();});
 const other=await ctx.newPage();await other.goto(`${baseURL}/editor`);await other.getByRole('dialog').waitFor();await other.getByRole('button',{name:'Close',exact:true}).click();
 const otherID=await other.evaluate(async()=>{const {editor}=await import('/src/lib/editor/editor.ts');const {beginRecoverySession,takeSnapshot}=await import('/src/lib/io/autosave.ts');beginRecoverySession();editor.commit('Other tab',d=>{d.bg='#abcdef';});return(await takeSnapshot()).id;});
 await page.evaluate(async()=>{const {clearAutosave}=await import('/src/lib/io/autosave.ts');await clearAutosave(globalThis.cleanupPoint);});
 assert.equal(await other.evaluate(async()=>{const {findAutosave}=await import('/src/lib/io/autosave.ts');return(await findAutosave()).id;}),otherID);await other.close();console.log('PASS cross-tab cleanup preserves another session');
 assert.deepEqual(errors,[]);await page.screenshot({path:'/tmp/brainimate-1.1-mobile.png'});console.log('PASS no browser errors');
} finally { await browser.close(); }
