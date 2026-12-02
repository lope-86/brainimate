import assert from 'node:assert/strict';
const {chromium,devices}=await import(process.env.PLAYWRIGHT_MODULE??'playwright');
const base=process.env.BASE_URL??'http://127.0.0.1:3001';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE??'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
try{
 const ctx=await browser.newContext({...devices['iPhone 13']});const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(`${base}/editor`);await page.getByRole('dialog').waitFor();await page.getByRole('button',{name:'Close',exact:true}).click();
 await page.evaluate(async()=>{const {setGroup}=await import('/src/lib/stores/preferences.ts');setGroup('general',{autosave:false});});
 const setup=async(kind='plain',transformed=false)=>page.evaluate(async({kind,transformed})=>{
  const {editor}=await import('/src/lib/editor/editor.ts');const {prepareSequence}=await import('/src/lib/io/image-sequence.ts');const {placeSequence}=await import('/src/lib/editor/image-sequence.ts');
  const files=await Promise.all(['a','b'].map(async n=>{
   // Isolate layout/border behavior from correspondence quality with two identical artworks.
   const image=new Image();image.src='/examples/pose/a.png';await image.decode();const c=document.createElement('canvas');c.width=c.height=192;const g=c.getContext('2d');g.drawImage(image,0,0,192,192);
   if(kind==='transparent'){const p=g.getImageData(0,0,192,192);for(let i=0;i<p.data.length;i+=4)if(p.data[i]===255&&p.data[i+1]===255&&p.data[i+2]===255)p.data[i+3]=0;g.putImageData(p,0,0);}
   if(kind==='hole')g.clearRect(156,156,16,16);
   if(kind==='detailed'){g.fillStyle='red';g.fillRect(0,94,1,1);}
   return new File([await new Promise(r=>c.toBlob(r,'image/png'))],`${n}.png`,{type:'image/png'});
  }));
  editor.newDoc(192,108,24);const prepared=await prepareSequence(files);const id=placeSequence(prepared.images,{artworkFps:12,sceneFps:24,fit:true});
  if(transformed)editor.commit('Transformed fixture',d=>{for(const key of d.layers.find(l=>l.id===id).keyframes){key.items[0].transform=[.54,.02,-.02,.54,45,-2];}});
  if(kind==='clipped')editor.commit('Clipped fixture',d=>{for(const key of d.layers.find(l=>l.id===id).keyframes)key.items[0].transform=[.5625,0,0,.5625,42,-24];});
  return {id,doc:JSON.parse(JSON.stringify(editor.doc))};
 },{kind,transformed});
 const plain=await setup();await page.getByRole('button',{name:'Image sequence animation',exact:true}).click();await page.getByRole('button',{name:'Local in-betweens…',exact:true}).click();const d=page.getByRole('dialog',{name:'Local in-betweens · Prototype',exact:true});
 await d.getByRole('combobox',{name:'Interpolation method',exact:true}).selectOption('flow');await d.getByRole('button',{name:'Generate preview',exact:true}).click();await d.getByRole('alert').filter({hasText:'Square artwork'}).waitFor();
 await d.getByRole('combobox',{name:'Source border handling',exact:true}).selectOption('border');await d.getByRole('button',{name:'Generate preview',exact:true}).click();await d.getByRole('heading',{name:/Preview ready/}).waitFor({timeout:10000}).catch(async()=>{throw Error('Padded generation: '+JSON.stringify(await d.getByRole('alert').allTextContents()));});
 assert.equal(await d.getByRole('button',{name:'Apply result layer',exact:true}).isEnabled(),false);await d.getByRole('button',{name:'View studio',exact:true}).click();
 assert.deepEqual(await page.evaluate(async()=>{const {editor}=await import('/src/lib/editor/editor.ts');return JSON.parse(JSON.stringify(editor.doc));}),plain.doc);
 console.log('PASS reproduced square opaque art / non-square scene rejection, explanatory UI, opt-in verified border extension generates a reviewed preview without changing source/document');
 for(const [kind,transformed,expected]of[['transparent',false,'pass'],['hole',false,'pass'],['plain',true,'pass'],['detailed',false,'detailed'],['clipped',false,'clipped']]){
  const fixture=await setup(kind,transformed);
  const result=await page.evaluate(async({id,background})=>{
   const {editor}=await import('/src/lib/editor/editor.ts');const {captureInterpolation}=await import('/src/lib/editor/interpolation.ts');const {generateInterpolation}=await import('/src/lib/io/interpolation.ts');
   try{const p=await generateInterpolation(captureInterpolation(id,{start:0,pairs:1,count:1,side:256,range:.25,mode:'flow',flowQuality:'strict',timing:'keep',background}),new AbortController().signal);
    const image=new Image();image.src=p.pairs[0].fromPreview;await image.decode();const c=document.createElement('canvas');c.width=image.naturalWidth;c.height=image.naturalHeight;c.getContext('2d').drawImage(image,0,0);
    return {ok:true,hole:[...c.getContext('2d').getImageData(134,92,1,1).data],doc:JSON.parse(JSON.stringify(editor.doc))};
   }catch(error){return {error:error.message,doc:JSON.parse(JSON.stringify(editor.doc))};}
  },{id:fixture.id,background:'border'});
  assert.deepEqual(result.doc,fixture.doc);if(expected==='pass')assert.equal(result.ok,true,`${kind}: ${result.error}`);else assert.match(result.error,new RegExp(expected));
  if(kind==='hole')assert.equal(result.hole[3],0,'Padding preserves interior transparent holes');
  console.log(`PASS ${kind}${transformed?' with affine transform':''}: ${result.ok?'generation, source pixels/assets retained':result.error}`);
 }
 assert.deepEqual(errors,[]);console.log('PASS border regression in Chromium. Native iPhone Safari normalization remains NOT TESTED.');
}finally{await browser.close();}
