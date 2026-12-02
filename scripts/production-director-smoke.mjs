import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { unzipSync, strFromU8 } from 'fflate';

const { chromium, devices } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const origin = process.env.BASE_URL ?? 'http://127.0.0.1:3095';
const output = process.env.DIRECTOR_TEST_OUTPUT ?? '/tmp/brainimate-director-smoke';
mkdirSync(output, { recursive: true });

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_EXECUTABLE ?? '/usr/bin/chromium',
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--no-proxy-server']
});

const project = (path) => {
  const zip = unzipSync(readFileSync(path));
  assert.ok(zip['document.json'], 'expected a real native project ZIP');
  return JSON.parse(strFromU8(zip['document.json']));
};

try {
  const context = await browser.newContext({ ...devices['iPhone 13'], acceptDownloads: true });
  await context.addInitScript(() => {
    delete window.showSaveFilePicker;
    delete window.showOpenFilePicker;
  });
  const page = await context.newPage();
  const errors = [], external = [];
  page.on('pageerror', error => { errors.push(error.message); console.error('Unexpected page error:', error.message); });
  page.on('request', request => {
    if (!request.url().startsWith(origin) &&
        !request.url().startsWith(origin.replace(/^http/, 'ws')) &&
        !/^(blob|data):/.test(request.url())) external.push(request.url());
  });

  assert.equal((await page.goto(`${origin}/editor`)).status(), 200);
  const welcome = page.getByRole('dialog', { name: 'Welcome to brainIMATE', exact: true });
  await welcome.getByRole('button', { name: 'Close', exact: true }).click();

  const open = async () => {
    await page.getByRole('button', { name: 'Image sequence animation', exact: true }).click();
    await page.getByRole('button', { name: 'Director Mode…', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Cinematic Director Mode', exact: true });
    await dialog.waitFor();
    return dialog;
  };

  const save = async (name) => {
    const dest = `${output}/${name}.brainimate`;
    const pending = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Save project', exact: true }).click();
    await (await pending).saveAs(dest);
    return { path: dest, doc: project(dest) };
  };

  async function load(path, expectedName) {
    const picker = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: 'Open a file', exact: true }).click();
    await (await picker).setFiles({
      name: 'Director-roundtrip.zip',
      mimeType: 'application/zip',
      buffer: readFileSync(path)
    });
    await page.getByRole('status').filter({ hasText: `Opened ${expectedName}` }).waitFor();
  }

  const blank = await save('blank');
  let dialog = await open();
  const button = name => dialog.getByRole('button', { name, exact: true });
  const input = name => dialog.locator('label').filter({
    hasText: new RegExp('^' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  }).locator('input, select');
  const canvas = () => dialog.getByLabel('Director preview', { exact: true });
  const canvasBytes = () => canvas().evaluate(node => node.toDataURL());
  const waitPixels = async bytes => page.waitForFunction(before => {
    const target = document.querySelector('canvas[aria-label="Director preview"]');
    return target && target.toDataURL() !== before;
  }, bytes);
  const seek = async frame => {
    await dialog.getByRole('slider', { name: 'Director timeline', exact: true }).fill(String(frame));
    await dialog.getByText(new RegExp('^Frame ' + frame + ' /')).waitFor();
  };
  const fillAndCommit = async (name, val) => {
    await input(name).fill(String(val));
    await input(name).press('Tab');
  };
  const selectShot = name => dialog.getByRole('region', { name: 'Shot storyboard' }).getByRole('button', { name }).click();
  const downloadDemo = async () => {
    const path = `${output}/moonlit-exchange-director.brainimate`;
    const pending = page.waitForEvent('download');
    await button('Download editable project').click();
    await (await pending).saveAs(path);
    return { path, doc: project(path) };
  };

  const exportMp4 = async (name) => {
    await page.getByRole('button', { name: 'Export', exact: true }).click();
    const exp = page.getByRole('dialog', { name: 'Export', exact: true });
    await exp.getByRole('combobox', { name: 'Format', exact: true }).selectOption('mp4');
    const path = `${output}/${name}.mp4`;
    const pending = page.waitForEvent('download');
    await exp.getByRole('button', { name: 'Export', exact: true }).click();
    await (await pending).saveAs(path);
    if (await exp.isVisible()) await exp.getByRole('button', { name: 'Close', exact: true }).click();
    return path;
  };

  const validateVideo = (path) => page.evaluate(async data => {
    const videos = await Promise.all([
      `data:video/mp4;base64,${data}`,
      '/examples/pro/moonlit-exchange.mp4'
    ].map(async source => {
      const video = document.createElement('video');
      video.muted = true;
      video.playsInline = true;
      video.style.cssText = 'position:fixed;left:0;top:0;width:64px;height:64px;pointer-events:none';
      document.body.appendChild(video);
      await new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(Error('MP4 load timed out')), 10000);
        video.addEventListener('loadeddata', () => { clearTimeout(timer); resolve(); }, { once: true });
        video.addEventListener('error', () => { clearTimeout(timer); reject(Error('MP4 load failed')); }, { once: true });
        video.src = source;
      });
      return video;
    }));
    const frame = async (video, time) => {
      const out=document.createElement('canvas');out.width=video.videoWidth;out.height=video.videoHeight;const ctx=out.getContext('2d');
      return new Promise((resolve,reject)=>{let done=false,id;const timer=setTimeout(()=>{done=true;video.pause();if(id)video.cancelVideoFrameCallback(id);reject(Error('Presented MP4 frame timed out'));},10000);
        const next=()=>{id=video.requestVideoFrameCallback((_,meta)=>{if(done)return;if(meta.mediaTime<time-.004){next();return;}done=true;clearTimeout(timer);video.pause();ctx.drawImage(video,0,0);resolve(ctx.getImageData(0,0,out.width,out.height).data);});};next();video.currentTime=time;video.play().catch(reject);});
    };
    const changed = (a, b) => {
      if (a.length !== b.length) throw Error('Camera export changed the project dimensions');
      let different = 0;
      for (let i = 0; i < a.length; i += 4)
        if (Math.max(Math.abs(a[i]-b[i]), Math.abs(a[i+1]-b[i+1]), Math.abs(a[i+2]-b[i+2])) > 20) different++;
      return different;
    };
    const [directed, phase4A] = videos;
    const [first, follow, settle, baseline] = [
      await frame(directed, 0.08), await frame(directed, 1.75),
      await frame(directed, 4.46), await frame(phase4A, 1.75)
    ];
    const result = {
      width: directed.videoWidth, height: directed.videoHeight, seconds: directed.duration,
      captureChanged: changed(first, follow), settleChanged: changed(follow, settle),
      cameraChanged: changed(follow, baseline)
    };
    for (const video of videos) video.remove();
    return result;
  }, readFileSync(path).toString('base64'));

  await button('Preview Moonlit demo').click();
  await button('Cancel Director sample').click();
  await dialog.getByRole('status').filter({hasText:'Director sample cancelled'}).waitFor();
  await button('Preview Moonlit demo').click();
  await dialog.getByRole('status').filter({ hasText: 'loaded as an isolated storyboard' }).waitFor();
  await dialog.getByRole('heading', { name: 'Moonlit Exchange', exact: true }).waitFor();
  assert.equal(await dialog.getByRole('slider', { name: 'Director timeline' }).getAttribute('max'), '143');
  assert.equal(await button('Apply Director storyboard').count(), 0, 'demo cannot overwrite the open project');

  // Real requestAnimationFrame playback must progress, drawing different pixels.
  const first = await canvasBytes();
  await button('Play Director preview').click();
  await page.waitForFunction(() => Number(document.querySelector('[aria-label="Director timeline"]')?.value) >= 5);
  await waitPixels(first);
  await button('Pause Director preview').click();
  console.log('PASS Director dialog opens and monitor advances on real animation frames');
  assert.notEqual(await canvasBytes(), first);
  await selectShot(/Impact and counter/);
  assert.equal(await input('Incoming transition').inputValue(), 'cut');
  assert.notEqual(await input('Track character').inputValue(), '');
  await selectShot(/Reset in the moonlight/);
  assert.equal(await input('Incoming transition').inputValue(), 'move');
  await input('Incoming transition').selectOption('dissolve');
  assert.equal(await input('Transition frames').inputValue(), '8');
  const atCut = await canvasBytes();
  await seek(106);
  await waitPixels(atCut);
  const inDissolve = await canvasBytes();
  await seek(112);
  await waitPixels(inDissolve);
  await page.screenshot({ path: `${output}/director-mobile.png` });

  for (const [width, height] of [[320,568], [390,844], [844,390], [768,1024], [1440,900]]) {
    await page.setViewportSize({ width, height });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.ok(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth));
    assert.ok((await button('Download editable project').boundingBox()).height >= 44);
  }
  await page.setViewportSize({ width: 390, height: 844 });

  await input('Incoming transition').selectOption('move');
  // Camera-segment reordering never retimes the source animation. Draft history
  // must recover exactly before we exercise native save/export below.
  await selectShot(/Impact and counter/);
  await button('Move shot earlier').click();assert.equal(await input('Shot in frame').inputValue(),'0');
  await button('Undo draft').click();assert.equal(await input('Shot in frame').inputValue(),'36');
  await button('Redo draft').click();assert.equal(await input('Shot in frame').inputValue(),'0');
  await button('Undo draft').click();
  await seek(50);const framed=await canvasBytes();
  const outputToggle=dialog.getByRole('checkbox',{name:'Enable Director framing in preview and export',exact:true});
  await outputToggle.uncheck();await waitPixels(framed);const wide=await canvasBytes();
  await outputToggle.check();await waitPixels(wide);
  console.log('PASS cancel, shot reordering/draft Undo/Redo and reversible original-wide comparison');

  for(const [name,value] of [['Wide',1],['Medium',1.35],['Close-up',1.8],['Dutch angle',1.3]]){
    await button(name).click();assert.equal(Number(await input('Camera zoom').inputValue()),value);await button('Undo draft').click();
  }
  const story=dialog.getByRole('region',{name:'Shot storyboard'});
  const count=await story.getByRole('button',{name:/^0[123]/}).count();
  for(const name of ['Add shot','Duplicate framing','Delete shot']){await button(name).click();await button('Undo draft').click();}
  assert.equal(await story.getByRole('button',{name:/^0[123]/}).count(),count);
  console.log('PASS framing presets and reversible add/duplicate/delete storyboard operations');

  const original = await downloadDemo();
  assert.deepEqual(original.doc.director.shots.map(s => [s.from, s.to, s.transition]), [
    [0, 35, 'cut'], [36, 101, 'cut'], [102, 143, 'move']
  ]);
  assert.equal(original.doc.director.impacts.length, 2);
  assert.ok(new Set(Object.values(original.doc.director.parallax)).size >= 3);
  const rigs = original.doc.layers.filter(l => l.type === 'rig');
  assert.deepEqual(rigs.map(l => [l.bones.length, l.keyframes.length]), [[19,144],[19,144]]);
  assert.equal(original.doc.director.shots[1].followRigId, rigs[0].id);
  // Optional exact cross-phase comparison with the user-reviewed native clip.
  // Fresh demo creation gives the same actors new IDs; remove only those IDs.
  if (process.env.APPROVED_PRO_PROJECT) {
    const canonical = doc => doc.layers.filter(layer => layer.type === 'rig').map(rig => ({
      name: rig.name,
      bones: rig.bones.map(({ id, parent, ...bone }) =>
        ({ ...bone, parent: parent === null ? null : rig.bones.findIndex(b => b.id === parent) })),
      keys: rig.keyframes.map(key => ({ frame: key.frame, poses: rig.bones.map(b => key.pose[b.id]) }))
    }));
    assert.deepEqual(canonical(original.doc), canonical(project(process.env.APPROVED_PRO_PROJECT)),
      'Director demo must retain the exact 38 bones and all 288 poses from the approved Pro project');
    console.log('PASS all 38 bone records and 288 editable pose records match the user-reviewed 4A project');
  }

  await button('Back to my project').click();
  await button('Back to studio').click();
  const unchanged = await save('after-isolated-demo');
  assert.deepEqual(unchanged.doc, blank.doc, 'isolated demo must not mutate the open scene');
  console.log('PASS actual monitor playback/scrub, cut and dissolve, tracking, five touch/desktop layouts, native sandbox download, original open project unchanged');

  // Open the downloaded sample in the normal editor so the standard Export path
  // proves use of the same cinematic framing, not merely preview playback.
  await load(original.path, 'Moonlit Exchange');
  const videoPath = await exportMp4('moonlit-exchange-director');
  const video = await validateVideo(videoPath);
  assert.equal(video.width, 640);
  assert.equal(video.height, 360);
  assert.ok(Math.abs(video.seconds - 6) < .05);
  assert.ok(video.captureChanged > 5000 && video.settleChanged > 5000 && video.cameraChanged > 5000, JSON.stringify(video));
  writeFileSync(`${output}/director-video-verification.json`, JSON.stringify(video, null, 2) + '\n');
  console.log('PASS real local MP4 export/decode, 640×360 / 6 seconds, movement across shots and different framing from Phase 4A', JSON.stringify(video));

  dialog = await open();
  await selectShot(/Impact and counter/);
  await fillAndCommit('Shot name', 'Impact retimed');
  await input('Incoming transition').selectOption('dip');
  await fillAndCommit('Transition frames', 5);
  await fillAndCommit('Key frame', 50);
  const originalFrame = await canvasBytes();
  await fillAndCommit('Camera X', 340);
  await fillAndCommit('Camera Y', 215);
  await fillAndCommit('Camera zoom', 1.70);
  await fillAndCommit('Camera roll (°)', -3);
  await input('Movement easing').selectOption('linear');
  await button('Set camera key').click();
  await dialog.getByRole('status').filter({ hasText: 'Camera key set at frame 50' }).waitFor();
  await waitPixels(originalFrame);
  await dialog.getByText('Layer depth and parallax', { exact: true }).click();
  const beforeParallax = await canvasBytes();
  await fillAndCommit('Distant sky and skyline depth', .38);
  await waitPixels(beforeParallax);
  await dialog.getByText('Fight impact effects', { exact: true }).click();
  await fillAndCommit('Impact frames', 7);
  await fillAndCommit('Shake (scene px)', 12);
  await fillAndCommit('Flash amount', .15);
  await seek(52);
  const beforeImpact = await canvasBytes();
  await button('Set impact at playhead').click();
  await dialog.getByRole('status').filter({ hasText: 'Impact set at frame 52' }).waitFor();
  await waitPixels(beforeImpact);

  await button('Apply Director storyboard').click();
  await dialog.getByRole('status').filter({ hasText: 'Director storyboard applied' }).waitFor();
  await button('Back to studio').click();
  const edited = await save('director-edit-validation');
  const editedShot = edited.doc.director.shots[1];
  assert.equal(editedShot.name, 'Impact retimed');
  assert.equal(editedShot.transition, 'dip');
  assert.equal(editedShot.transitionFrames, 5);
  assert.equal(editedShot.followRigId, rigs[0].id);
  assert.deepEqual(editedShot.keys.find(k => k.frame === 50), { frame: 50, x: 340, y: 215, zoom: 1.7, roll: -3, ease: 'linear' });
  const sky = edited.doc.layers.find(l => l.name === 'Distant sky and skyline');
  assert.equal(edited.doc.director.parallax[sky.id], .38);
  assert.deepEqual(edited.doc.director.impacts.find(i => i.frame === 52), { frame: 52, frames: 7, strength: 12, flash: .15 });
  assert.deepEqual(edited.doc.layers, original.doc.layers, 'all native artwork and actor pose keys must remain untouched');

  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  assert.deepEqual((await save('director-undo')).doc.director, original.doc.director);
  await page.getByRole('button', { name: 'Redo', exact: true }).click();
  assert.deepEqual((await save('director-redo')).doc.director, edited.doc.director);
  await load(edited.path, 'Moonlit Exchange');
  assert.deepEqual((await save('director-reopened')).doc.director, edited.doc.director);
  console.log('PASS editable pans/zooms/roll/linear keys, dip, adjusted depth, animated impact, Apply/Undo/Redo, native ZIP reopen with untouched scene layers');

  assert.deepEqual(errors, []);
  assert.deepEqual(external, []);
} finally {
  await browser.close();
}
