<script lang="ts">
  import { onDestroy, onMount, untrack } from 'svelte';
  import Dialog from '../Dialog.svelte';
  import { docLength, isLayerShown } from '$lib/anim/timeline';
  import { pause } from '$lib/anim/playback';
  import { newId } from '$lib/core/ids';
  import type { Doc } from '$lib/core/types';
  import { docVersion, editor } from '$lib/editor/editor';
  import { frameCanvas, prepareExport } from '$lib/io/render';
  import { projectFileName, serialize } from '$lib/io/project';
  import { downloadBlob } from '$lib/io/save';
  import {
    directorDepthLayers, makeDirectorTrack, sanitizeDirectorTrack, type CameraKey, type DirectorShot,
    type DirectorImpact, type DirectorTrack
  } from '$lib/director/camera';
  import { createDirectorDemo } from '$lib/director/demo';

  let { onclose }: { onclose: () => void } = $props();
  function baseTrack(doc: Doc) {
    return sanitizeDirectorTrack(doc.director, doc) ?? makeDirectorTrack(doc);
  }
  function copyTrack(track: DirectorTrack) {
    return structuredClone(track);
  }

  const initialDoc = editor.doc;
  const initialTrack = copyTrack(baseTrack(initialDoc));
  const initialShot = initialTrack.shots[0];
  const initialKey = initialShot?.keys[0];
  let source = $state.raw<Doc>(initialDoc);
  let sample = $state.raw<Doc | null>(null);
  let projectTrack = $state.raw<DirectorTrack>(initialTrack);
  let sampleTrack = $state.raw<DirectorTrack | null>(null);
  const scene = $derived(sample ?? source);
  const track = $derived(sample && sampleTrack ? sampleTrack : projectTrack);
  let shotId = $state(initialShot?.id ?? '');
  const shots = $derived([...track.shots].sort((a, b) => a.from - b.from || a.to - b.to));
  const shot = $derived(shots.find(s => s.id === shotId) ?? shots[0]);
  const index = $derived(shots.findIndex(s => s.id === shot?.id));
  const last = $derived(Math.max(0, docLength(scene) - 1));
  const art = $derived(directorDepthLayers(scene).filter(l => isLayerShown(scene.layers, l)));
  const rigs = $derived(scene.layers.filter(l => l.type === 'rig' && l.character && isLayerShown(scene.layers, l)));
  const stale = $derived.by(() => { void $docVersion; return editor.doc !== source; });
  let tick = $state(0);
  let playing = $state(false), loop = $state(true);
  let pending = $state(false), status = $state(''), warning = $state(''), previewError = $state('');
  let ready = $state.raw<Doc | null>(null);
  let canvas = $state<HTMLCanvasElement | null>(null);
  let keyTick = $state(initialKey?.frame ?? 0);
  let x = $state(initialKey?.x ?? initialDoc.width / 2), y = $state(initialKey?.y ?? initialDoc.height / 2);
  let zoom = $state(initialKey?.zoom ?? 1), roll = $state(initialKey?.roll ?? 0);
  let ease = $state<CameraKey['ease']>(initialKey?.ease ?? 'smooth');
  let impactFrames = $state(8), impactStrength = $state(7), impactFlash = $state(.25);
  let alive = true;

  $effect(() => {
    const doc = scene;
    let current = true;
    ready = null;
    previewError = '';
    void prepareExport(doc).then(() => { if (current) ready = doc; })
      .catch(() => { if (current) previewError = 'Could not prepare the preview artwork.'; });
    return () => { current = false; };
  });

  const framedDoc = $derived({ ...scene, director: track });
  const render = $derived.by(() => {
    if (!canvas || ready !== scene) return null;
    const k = Math.min(1, 704 / Math.max(scene.width, scene.height));
    return frameCanvas(framedDoc, Math.max(1, Math.round(scene.width * k)), Math.max(1, Math.round(scene.height * k)), false);
  });
  $effect(() => {
    const r = render, target = canvas;
    if (!r || !target) return;
    try {
      if (target.width !== r.width) target.width = r.width;
      if (target.height !== r.height) target.height = r.height;
      r.draw(tick);
      target.getContext('2d')?.drawImage(r.canvas, 0, 0);
    } catch {
      previewError = 'This frame could not be previewed. The current project has not been changed.';
      playing = false;
    }
  });

  $effect(() => {
    if (!playing || !render) return;
    const initial = untrack(() => tick);
    const start = performance.now(), fps = scene.fps, end = last;
    let req = 0;
    function step(now: number) {
      const next = initial + Math.floor((now - start) * fps / 1000);
      if (next >= end + 1 && !loop) {
        tick = end;
        playing = false;
        return;
      }
      tick = next % (end + 1);
      req = requestAnimationFrame(step);
    }
    req = requestAnimationFrame(step);
    return () => cancelAnimationFrame(req);
  });

  function centerKey(frame: number): CameraKey {
    return { frame, x: scene.width / 2, y: scene.height / 2, zoom: 1, roll: 0, ease: 'smooth' };
  }
  function useKey(key: CameraKey) {
    ({ frame: keyTick, x, y, zoom, roll, ease } = key);
  }
  function asNumber(e: Event, fallback: number) {
    const value = (e.currentTarget as HTMLInputElement).valueAsNumber;
    return Number.isFinite(value) ? value : fallback;
  }
  const bound = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max);
  function jump(frame: number) { playing = false; tick = bound(Math.round(frame), 0, last); }

  function update(next: DirectorTrack) {
    playing = false;
    warning = '';
    previewError = '';
    if (sample) sampleTrack = next;
    else projectTrack = next;
  }
  function updateShot(patch: Partial<DirectorShot>) {
    if (shot) update({ ...track, shots: track.shots.map(s => s.id === shot.id ? { ...s, ...patch } : s) });
  }
  function chooseShot(next: DirectorShot) {
    shotId = next.id;
    jump(next.from);
    useKey(next.keys[0] ?? centerKey(next.from));
  }
  function rename(e: Event) {
    const name = (e.currentTarget as HTMLInputElement).value.trim().slice(0, 80);
    if (name) updateShot({ name });
    else if (shot) (e.currentTarget as HTMLInputElement).value = shot.name;
  }
  function editBoundary(edge: 'from' | 'to', raw: number) {
    if (!shot) return;
    const from = edge === 'from' ? bound(Math.round(raw), (shots[index - 1]?.to ?? -1) + 1, shot.to) : shot.from;
    const to = edge === 'to' ? bound(Math.round(raw), shot.from, (shots[index + 1]?.from ?? (last + 1)) - 1) : shot.to;
    const keys = shot.keys.filter(k => k.frame >= from && k.frame <= to);
    if (!keys.length) keys.push({ ...(shot.keys[0] ?? centerKey(from)), frame: from });
    updateShot({ from, to, keys, transitionFrames: Math.min(shot.transitionFrames, to - from + 1) });
    jump(bound(tick, from, to));
    useKey(keys[0]);
  }
  function addShot(duplicate: boolean) {
    if (!shot || shots.length >= 64) return;
    const nextStart = shots[index + 1]?.from ?? (last + 1);
    const spare = nextStart - shot.to - 1;
    let from: number;
    let to: number;
    let updated = track.shots;
    if (spare > 0) {
      from = shot.to + 1;
      to = nextStart - 1;
    } else {
      if (shot.from === shot.to) {
        warning = 'No room for another shot here. Add more timeline frames or select a longer shot to split.';
        return;
      }
      from = tick > shot.from && tick <= shot.to ? tick : Math.floor((shot.from + shot.to + 1) / 2);
      to = shot.to;
      const leftKeys = shot.keys.filter(k => k.frame < from);
      if (!leftKeys.length) leftKeys.push({ ...(shot.keys[0] ?? centerKey(shot.from)), frame: shot.from });
      updated = updated.map(s => s.id === shot.id ? { ...s, to: from - 1, keys: leftKeys,
        transitionFrames: Math.min(s.transitionFrames, from - shot.from) } : s);
    }
    const existing = shot.keys.filter(k => k.frame >= from && k.frame <= to);
    const keys = duplicate && existing.length ? existing : [
      duplicate ? { ...(shot.keys[0] ?? centerKey(from)), frame: from } : centerKey(from)
    ];
    const next: DirectorShot = {
      id: newId(), name: duplicate ? (shot.name.slice(0, 74) + ' copy') : `Shot ${shots.length + 1}`,
      from, to, keys, transition: duplicate ? shot.transition : 'cut',
      transitionFrames: duplicate ? Math.min(shot.transitionFrames, to - from + 1) : 0,
      followRigId: duplicate ? shot.followRigId : null
    };
    update({ ...track, shots: [...updated, next] });
    chooseShot(next);
  }
  function deleteShot() {
    if (!shot || shots.length <= 1) return;
    const next = shots[index - 1] ?? shots[index + 1];
    update({ ...track, shots: track.shots.filter(s => s.id !== shot.id) });
    chooseShot(next);
  }
  function seekKey(frame: number) {
    if (!shot) return;
    const target = bound(Math.round(frame), shot.from, shot.to);
    const exact = shot.keys.find(k => k.frame === target);
    if (exact) useKey(exact);
    else keyTick = target;
    jump(target);
  }
  function setKey() {
    if (!shot) return;
    const frame = bound(Math.round(keyTick), shot.from, shot.to);
    const key: CameraKey = { frame, x, y, zoom, roll, ease };
    const keys = [...shot.keys.filter(k => k.frame !== frame), key].sort((a, b) => a.frame - b.frame);
    updateShot({ keys });
    jump(frame);
    useKey(key);
    status = `Camera key set at frame ${frame}.`;
  }
  function deleteKey() {
    if (!shot || shot.keys.length <= 1) return;
    const keys = shot.keys.filter(k => k.frame !== keyTick);
    updateShot({ keys });
    useKey(keys[0]);
    status = 'Camera key removed.';
  }
  function preset(which: 'wide' | 'medium' | 'close' | 'dutch') {
    zoom = { wide: 1, medium: 1.35, close: 1.8, dutch: 1.3 }[which];
    roll = which === 'dutch' ? -10 : 0;
    if (which === 'wide') { x = scene.width / 2; y = scene.height / 2; }
    setKey();
  }
  function adjustLayer(id: string, value: number) {
    update({ ...track, parallax: { ...track.parallax, [id]: value } });
  }
  function setImpact() {
    const value: DirectorImpact = { frame: tick, frames: impactFrames, strength: impactStrength, flash: impactFlash };
    update({ ...track, impacts: [...track.impacts.filter(i => i.frame !== tick), value].sort((a,b) => a.frame - b.frame) });
    status = `Impact set at frame ${tick}.`;
  }
  function selectImpact(value: DirectorImpact) {
    jump(value.frame);
    impactStrength = value.strength;
    impactFlash = value.flash;
    impactFrames = value.frames;
  }
  function deleteImpact(at: number) {
    update({ ...track, impacts: track.impacts.filter(i => i.frame !== at) });
    status = 'Impact removed.';
  }

  async function openSample() {
    if (pending) return;
    pause();
    playing = false;
    pending = true;
    warning = '';
    try {
      const demo = await createDirectorDemo();
      if (!alive) return;
      sampleTrack = copyTrack(baseTrack(demo));
      sample = demo;
      const first = sampleTrack.shots[0];
      if (first) chooseShot(first);
      else { shotId = ''; tick = 0; }
      status = 'Original Moonlit demo loaded as an isolated storyboard. Your open project is unchanged.';
    } catch {
      if (alive) warning = 'Could not load the local Moonlit demo.';
    } finally {
      if (alive) pending = false;
    }
  }
  function returnToProject() {
    sample = null;
    sampleTrack = null;
    const first = projectTrack.shots[0];
    if (first) chooseShot(first);
    else { shotId = ''; tick = 0; }
    status = 'Back to your open project.';
  }
  function reload() {
    source = editor.doc;
    projectTrack = copyTrack(baseTrack(source));
    returnToProject();
  }
  function cleaned() {
    return sanitizeDirectorTrack(track, scene);
  }
  function apply() {
    if (sample || stale) return;
    const value = cleaned();
    if (!value) { warning = 'No valid shot remains. Add a shot before applying.'; return; }
    const old = editor.doc.director;
    if (JSON.stringify(value) !== JSON.stringify(old)) {
      editor.commit('Apply Director storyboard', d => { d.director = value; });
      source = editor.doc;
    }
    projectTrack = copyTrack(value);
    status = 'Director storyboard applied. Save the project to keep it; Export uses this camera track.';
  }
  function download() {
    const value = cleaned();
    if (!value) { warning = 'No valid shot remains. Add a shot before saving.'; return; }
    const doc = { ...scene, director: value };
    downloadBlob(serialize(doc), projectFileName(doc.name + ' · Director'));
    status = 'Editable Director project download started. Check Files or Downloads.';
  }
  function close() { playing = false; onclose(); }
  onMount(pause);
  onDestroy(() => { alive = false; });
</script>

<Dialog title="Cinematic Director Mode" description="Frame the action, cut your shots and polish impacts without changing the character animation." width={1060} onclose={close}>
  <div class="studio">
    <section class="monitor" aria-label="Director shot monitor">
      <div class="heading"><div><span class="eyebrow">PHASE 4B · CAMERA &amp; EDIT</span><h3>{sample ? 'Moonlit Exchange' : scene.name || 'Your scene'}</h3></div><span class="mode">{sample ? 'ISOLATED DEMO' : 'LOCAL DRAFT'}</span></div>
      {#if sample}<p class="hint">This is a sandbox copy. You can change or download its shots without changing your project.</p>
      {:else}<p class="hint">Preview changes here first. Apply and save to keep the camera track with your project.</p>{/if}
      <div class="screen"><canvas aria-label="Director preview" bind:this={canvas}></canvas></div>
      {#if previewError}<p role="alert" class="error">{previewError}</p>{/if}
      <div class="transport">
        <button onclick={() => jump(tick - 1)} disabled={tick <= 0}>Back one frame</button>
        <button class="primary" disabled={!render || last === 0} onclick={() => { if (!playing && tick === last) tick = 0; playing = !playing; }}>{playing ? 'Pause Director preview' : 'Play Director preview'}</button>
        <button onclick={() => jump(tick + 1)} disabled={tick >= last}>Next frame</button>
        <label class="toggle"><input type="checkbox" bind:checked={loop}/>Loop</label>
      </div>
      <label>Director timeline <input type="range" aria-label="Director timeline" min={0} max={last} step={1} value={tick} disabled={last === 0} oninput={e => jump(asNumber(e, 0))}/></label>
      <p class="timecode">Frame {tick} / {last} · {(tick / scene.fps).toFixed(2)} s</p>
    </section>
    <section aria-label="Shot storyboard">
      <div class="heading"><div><span class="eyebrow">01 · SEQUENCE</span><h3>Shot storyboard</h3></div><span class="mode">{shots.length} {shots.length === 1 ? 'SHOT' : 'SHOTS'}</span></div>
      <div class="story">
        {#each shots as item, i (item.id)}
          <button aria-pressed={item.id === shot?.id} onclick={() => chooseShot(item)} class:chosen={item.id === shot?.id}>
            <span class="number">{String(i + 1).padStart(2, '0')}</span><strong>{item.name}</strong><span>{item.from}–{item.to} · {item.transition}</span>
          </button>
        {/each}
      </div>
      <div class="actions">
        <button onclick={() => addShot(false)} disabled={!shot || shots.length >= 64}>Add shot</button>
        <button onclick={() => addShot(true)} disabled={!shot || shots.length >= 64}>Duplicate framing</button>
        <button onclick={deleteShot} disabled={shots.length <= 1}>Delete shot</button>
      </div>
      <p class="hint">Add a shot in the next gap, or split this shot at the playhead. Change its in/out frames to manage when it plays. Transitions blend in from a contiguous earlier shot.</p>
      {#if shot}
        <div class="fields">
          <label>Shot name <input type="text" maxlength={80} value={shot.name} onchange={rename}/></label>
          <label>Shot in frame <input type="number" min={(shots[index-1]?.to ?? -1) + 1} max={shot.to} value={shot.from} onchange={e => editBoundary('from', asNumber(e, shot!.from))}/></label>
          <label>Shot out frame <input type="number" min={shot.from} max={(shots[index+1]?.from ?? last + 1) - 1} value={shot.to} onchange={e => editBoundary('to', asNumber(e, shot!.to))}/></label>
          <label>Incoming transition
            <select value={shot.transition} onchange={e => { const transition = e.currentTarget.value as DirectorShot['transition']; updateShot({ transition, transitionFrames: transition !== 'cut' && !shot!.transitionFrames ? Math.min(8, shot!.to - shot!.from + 1) : shot!.transitionFrames }); }}>
              <option value="cut">Hard cut</option><option value="dissolve">Cross dissolve</option><option value="dip">Dip to black</option>
            </select>
          </label>
          <label>Transition frames <input type="number" min={2} max={Math.min(48, shot.to-shot.from+1)} disabled={shot.transition === 'cut' || shot.to === shot.from} value={Math.max(2, shot.transitionFrames)} onchange={e => updateShot({ transitionFrames: bound(Math.round(asNumber(e, 8)), 2, Math.min(48, shot!.to-shot!.from+1)) })}/></label>
          <label>Track character
            <select value={shot.followRigId ?? ''} onchange={e => updateShot({ followRigId: e.currentTarget.value || null })}>
              <option value="">No tracking · manual camera</option>{#each rigs as rig (rig.id)}<option value={rig.id}>{rig.name}</option>{/each}
            </select>
          </label>
        </div>
        {#if shot.followRigId}<p class="hint">The camera starts at the keyed X/Y and follows the rig’s movement relative to the first frame.</p>{/if}
      {/if}
    </section>
    {#if shot}
      <section aria-label="Editable camera keys">
        <span class="eyebrow">02 · LENS</span><h3>Camera keyframes</h3>
        <div class="actions keys">
          {#each shot.keys as key (key.frame)}<button aria-pressed={key.frame === keyTick} class:chosen={key.frame === keyTick} onclick={() => seekKey(key.frame)}>Frame {key.frame}</button>{/each}
          <button onclick={() => seekKey(tick)}>Use playhead</button>
        </div>
        <div class="fields">
          <label>Key frame <input type="number" min={shot.from} max={shot.to} value={keyTick} onchange={e => seekKey(asNumber(e, keyTick))}/></label>
          <label>Camera X <input type="number" min={-scene.width} max={scene.width * 2} value={x} step="1" onchange={e => x = bound(asNumber(e, x), -scene.width, scene.width * 2)}/></label>
          <label>Camera Y <input type="number" min={-scene.height} max={scene.height * 2} value={y} step="1" onchange={e => y = bound(asNumber(e, y), -scene.height, scene.height * 2)}/></label>
          <label>Camera zoom <input type="number" min=".5" max="5" step=".05" value={zoom} onchange={e => zoom = bound(asNumber(e, zoom), .5, 5)}/></label>
          <label>Camera roll (°) <input type="number" min="-35" max="35" step="1" value={roll} onchange={e => roll = bound(asNumber(e, roll), -35, 35)}/></label>
          <label>Movement easing <select bind:value={ease}><option value="smooth">Smooth</option><option value="linear">Linear</option><option value="hold">Hold</option></select></label>
        </div>
        <div class="actions">
          <button class="primary" onclick={setKey}>Set camera key</button>
          <button disabled={shot.keys.length <= 1 || !shot.keys.some(k => k.frame === keyTick)} onclick={deleteKey}>Delete camera key</button>
          <button onclick={() => preset('wide')}>Wide</button><button onclick={() => preset('medium')}>Medium</button><button onclick={() => preset('close')}>Close-up</button><button onclick={() => preset('dutch')}>Dutch angle</button>
        </div>
        <p class="hint">Framing presets set a key at the selected frame. Set another key later in the shot to animate a pan, zoom or roll.</p>
      </section>
    {/if}
    <section aria-label="Depth and fight impacts">
      <span class="eyebrow">03 · FINISH</span><h3>Depth &amp; impacts</h3>
      <details>
        <summary>Layer depth and parallax</summary>
        <p class="hint">Use smaller values for distant layers and larger values for foreground art. A value of 1 follows the main camera. Only unbound scenery has separate depth; rigged character layers move together.</p>
        {#if art.length}
          <div class="fields">
            {#each art as l (l.id)}<label>{l.name} depth <input type="number" min="0" max="2" step=".05" value={track.parallax[l.id] ?? 1} onchange={e => adjustLayer(l.id, bound(asNumber(e, 1), 0, 2))}/></label>{/each}
          </div>
        {:else}<p>Add a separate, unbound scenery layer to set its depth.</p>{/if}
      </details>
      <details>
        <summary>Fight impact effects</summary>
        <p class="hint">Add a brief camera shake and optional flash at the playhead. The rig and pose keys stay as they are.</p>
        <div class="fields">
          <label>Shake (scene px) <input type="number" min="0" max="48" step="1" value={impactStrength} onchange={e => impactStrength = bound(asNumber(e, impactStrength), 0, 48)}/></label>
          <label>Flash amount <input type="number" min="0" max=".6" step=".05" value={impactFlash} onchange={e => impactFlash = bound(asNumber(e, impactFlash), 0, .6)}/></label>
          <label>Impact frames <input type="number" min="1" max="48" step="1" value={impactFrames} onchange={e => impactFrames = bound(Math.round(asNumber(e, impactFrames)), 1, 48)}/></label>
        </div>
        <div class="actions"><button onclick={setImpact}>Set impact at playhead</button></div>
        {#if track.impacts.length}
          <ul>
            {#each track.impacts as impact (impact.frame)}
              <li><button onclick={() => selectImpact(impact)}>Edit impact at frame {impact.frame}</button><button onclick={() => deleteImpact(impact.frame)}>Remove impact at frame {impact.frame}</button></li>
            {/each}
          </ul>
        {/if}
      </details>
    </section>
    {#if pending}<p role="status">Loading the original Moonlit demo…</p>{/if}
    {#if status}<p role="status" aria-live="polite">{status}</p>{/if}
    {#if warning}<p role="alert" class="error">{warning}</p>{/if}
    {#if !sample && stale}<p role="alert" class="error">The open scene changed. Reload it before applying this draft. <button onclick={reload}>Reload current project</button></p>{/if}
  </div>

  {#snippet footer()}
    <div class="footer">
      {#if sample}<button onclick={returnToProject}>Back to my project</button>
      {:else}<button disabled={pending} onclick={openSample}>Preview Moonlit demo</button>{/if}
      <button disabled={pending} onclick={download}>Download editable project</button>
      {#if !sample}<button class="primary" disabled={pending || stale || !shot} onclick={apply}>Apply Director storyboard</button>{/if}
      <button onclick={close}>Back to studio</button>
    </div>
  {/snippet}
</Dialog>
<style>
  .studio{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px;min-width:0}
  .studio>p{grid-column:1/-1}
  section{min-width:0;padding:14px;background:var(--bg-surface-raised,#141c2a);border:1px solid var(--border,#36415a);border-radius:8px}
  h3{font-size:19px;margin:3px 0 10px;overflow-wrap:anywhere}
  p{margin:5px 0;line-height:1.45}
  .hint,.timecode{font-size:14px;color:var(--text-muted,#9da9bc)}
  .eyebrow,.number,.mode,.timecode{font-variant-numeric:tabular-nums}
  .eyebrow{font-size:12px;color:var(--text-muted,#9da9bc);font-weight:700;letter-spacing:.09em}
  .heading{display:flex;justify-content:space-between;align-items:flex-start;gap:8px}
  .mode{padding:5px 8px;border:1px solid var(--border,#36415a);border-radius:4px;font-size:11px;letter-spacing:.06em;white-space:nowrap}
  .screen{margin:10px 0;background:#0a101c;border:1px solid var(--border,#36415a);border-radius:5px;overflow:hidden}
  canvas{display:block;width:100%;height:auto;max-height:35vh;object-fit:contain;aspect-ratio:auto}
  .actions,.transport,.footer{display:flex;flex-wrap:wrap;gap:7px;margin:8px 0;max-width:100%}
  .footer{justify-content:flex-end;margin:0}
  button,input[type=number],input[type=text],select{border:1px solid var(--border,#52607c);background:var(--bg-surface,#222d41);color:var(--text,#f4f5f8);min-height:44px;border-radius:6px;padding:7px 10px;font-size:14px}
  button{cursor:pointer;max-width:100%;overflow-wrap:anywhere}
  button:disabled{opacity:.55;cursor:default}
  button:focus-visible,input:focus-visible,select:focus-visible,summary:focus-visible{outline:2px solid #80cfc4;outline-offset:2px}
  .chosen,.primary{border-color:#74c8be;box-shadow:inset 0 0 0 1px #74c8be50}
  .primary{font-weight:650}
  .story{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(112px,100%),1fr));gap:6px}
  .story button{display:flex;flex-direction:column;text-align:left;gap:3px;min-width:0}
  .story button>span{font-size:12px;color:var(--text-muted,#9da9bc)}
  .story strong{overflow-wrap:anywhere}
  .number{font-size:11px;font-weight:700;color:#83d2c6}
  .fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(132px,100%),1fr));gap:8px;margin-top:8px}
  label{display:flex;flex-direction:column;gap:5px;font-size:14px;min-width:0;overflow-wrap:anywhere}
  .fields :is(input,select){width:100%;min-width:0;max-width:100%;box-sizing:border-box;font-size:16px}
  input[type=range]{width:100%;min-height:44px}
  .toggle{display:flex;flex-direction:row;gap:6px;align-items:center;min-height:44px}
  .toggle input{width:22px;height:22px}
  details{border-top:1px solid var(--border,#36415a);padding:2px 0}
  summary{min-height:44px;cursor:pointer;line-height:44px}
  ul{list-style:none;padding:0;margin:6px 0}
  li{display:flex;gap:6px;flex-wrap:wrap;padding:4px 0}
  .error{color:#ffbfbb}
  @media(max-width:720px){.studio{grid-template-columns:minmax(0,1fr)}}
  @media(max-width:460px){section{padding:9px}.footer>button{flex:1 1 112px}.transport>button{flex:1 1 110px}.mode{white-space:normal}}
</style>
