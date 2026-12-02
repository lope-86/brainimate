<script lang="ts">
  import { onDestroy } from 'svelte';
  import Dialog from '../Dialog.svelte';
  import SelectField from '../SelectField.svelte';
  import NumberField from '../NumberField.svelte';
  import PlaybackSpeed from '../PlaybackSpeed.svelte';
  import { openExample } from '$lib/io/files';
  import { activeLayer, playbackSpeed } from '$lib/stores/app';
  import type { InterpolationMode } from '$lib/anim/interpolation';
  import { docVersion, editor, historyState } from '$lib/editor/editor';
  import { pause } from '$lib/anim/playback';
  import { redo, undo } from '$lib/editor/commands';
  import { applyInterpolation, captureInterpolation, currentInterpolation, interpolationTimeline, planInterpolation, type InterpolationOptions, type InterpolationPreview } from '$lib/editor/interpolation';
  import { generateInterpolation } from '$lib/io/interpolation';
  import { checkpointCommitted } from '$lib/io/autosave';
  import {interpolationPreferenceKey,readInterpolationPreferences,writeInterpolationPreferences} from '$lib/io/interpolation-preferences';
  import RecoveryStatus from '../RecoveryStatus.svelte';

  let { onclose, layerId }: { onclose: () => void; layerId?: string } = $props();
  let target = $state('');
  let start = $state(0), pairs = $state(1), count = $state(1), side = $state<256 | 512>(256);
  let mode = $state<InterpolationMode>('motion'), timing = $state<'keep' | 'extend'>('keep'), range = $state(0.25);
  let flowQuality = $state<'strict'|'balanced'>('strict');
  let background = $state<'none'|'border'>('none');
  let poseModel=$state<'standard'|'wide'>('standard'),overlap=$state<'blend'|'sharp'>('blend'),detailLock=$state<0|.25|.4>(0);
  let busy = $state(false), progress = $state(''), error = $state(''), notice = $state(''), reviewed = $state(false);
  let preview = $state.raw<InterpolationPreview | null>(null);
  let selectedPair = $state(0), tick = $state(0), playing = $state(false);
  let previewTiming = $state('scene'),previewScope=$state('pair'),sceneBatch=$state(false);
  let controller: AbortController | null = null;
  let generation = 0;
  let loadedKey=$state('');
  const layers = $derived.by(() => { void $docVersion; return editor.doc.layers.filter(l => l.type === 'normal' && l.imageSequence?.version === 1); });
  const source = $derived(layers.find(l => target ? l.id === target : l.id === (layerId || $activeLayer) && l.visible) ?? layers.find(l => l.visible) ?? layers[0]);
  const options: InterpolationOptions = $derived({ start, pairs, count, side, mode, timing, range, flowQuality, background, poseModel, overlap, detailLock, sceneBatch });
  $effect(()=>{
    void $docVersion;if(!source)return;
    const key=interpolationPreferenceKey(editor.doc,source);if(key===loadedKey)return;
    const o=readInterpolationPreferences(editor.doc,source);loadedKey=key;
    start=o.start;pairs=o.pairs;count=o.count;side=o.side;mode=o.mode;timing=o.timing;range=o.range;
    flowQuality=o.flowQuality??'strict';background=o.background??'none';poseModel=o.poseModel??'standard';overlap=o.overlap??'blend';detailLock=o.detailLock??0;sceneBatch=o.sceneBatch??false;
    playing=false;
  });
  $effect(()=>{if(loadedKey&&source&&loadedKey===interpolationPreferenceKey(editor.doc,source))writeInterpolationPreferences(loadedKey,options);});
  const planProblem=$derived.by(()=>{void $docVersion;if(!source)return '';try{planInterpolation(editor.doc,source.id,options);return '';}catch(e){return e instanceof Error?e.message:'Check source settings.';}});
  const stale = $derived.by(() => {
    void $docVersion;
    return !!preview && (!currentInterpolation(preview.request) || preview.request.layerId !== source?.id || JSON.stringify(options) !== JSON.stringify(preview.request.options));
  });
  const pair = $derived(preview?.pairs[selectedPair]);
  const steps=$derived(preview?interpolationTimeline(preview,previewScope==='all'?undefined:selectedPair):[]);
  const frames=$derived(steps.map(s=>s.data));
  const image=$derived(frames[Math.min(tick,Math.max(0,frames.length-1))]);
  const previewHolds=$derived(steps.map(s=>s.hold));
  $effect(() => {
    if (!playing || !frames.length || !preview) return;
    const delay = previewTiming==='scene' ? 1000*(previewHolds[tick] ?? 1)/preview.request.doc.fps : 125;
    const timer = setTimeout(() => (tick = (tick + 1) % frames.length), Math.max(8,delay/$playbackSpeed));
    return () => clearTimeout(timer);
  });
  async function generate() {
    if (!source || busy) return;
    pause(); playing = false; reviewed = false; error = ''; notice = ''; preview = null;
    const id = ++generation;
    controller = new AbortController(); const signal = controller.signal;
    busy = true;
    try {
      const request = captureInterpolation(source.id, options);
      progress='Checkpointing committed project edits (the preview is transient)…';
      await checkpointCommitted();
      if(signal.aborted||id!==generation)return;
      const result = await generateInterpolation(request, signal, text => { if (id === generation) progress = text; });
      if (!signal.aborted && id === generation) { preview = result; selectedPair = 0; previewScope=result.pairs.length>1?'all':'pair';tick = 0; }
    } catch (e) { if (!signal.aborted && id === generation) error = e instanceof Error ? e.message : 'Could not generate a local preview.'; }
    finally { if (id === generation) { busy = false; controller = null; progress = ''; } }
  }
  function cancel() {
    controller?.abort(); controller = null; generation++; busy = false; progress = ''; playing = false;
    notice = 'Generation cancelled. Your project was not changed.';
  }
  function apply() {
    if (!preview || stale || !reviewed) return;
    playing = false; error = '';
    try {
      target = applyInterpolation(preview); preview = null; reviewed = false; start = 0;
      void checkpointCommitted();
      notice = 'Applied a new result layer. The original sequence is kept and hidden. Undo restores its visibility and removes this result.';
    } catch (e) { error = e instanceof Error ? e.message : 'Could not apply the result.'; }
  }
  function close() { controller?.abort(); generation++; playing = false; onclose(); }
  onDestroy(() => { controller?.abort(); generation++; });
</script>

<Dialog title="Local in-betweens · Prototype" description="Generate intermediate PNGs on this device. No account, model download or remote processing." width={780} onclose={close}>
  <div class="interpolation">
    <RecoveryStatus />
    <p class="hint">An unapplied preview exists only in this dialog. Apply after review, then confirm the browser copy is current or download the project before leaving Safari. Closing this dialog discards its preview.</p>
    <p class="warning">Aligned motion moves a whole drawing. Local pose flow follows small independent movements on a matching flat or transparent background. Neither reconstructs hidden parts or guarantees faces or character consistency. Dissolve can ghost.</p>
    <div class="actions">
      <button class="btn" disabled={busy} onclick={()=>{close();openExample('interpolation-motion.brainimate');}}>Open motion demo</button>
      <button class="btn" disabled={busy} onclick={()=>{close();openExample('interpolation-expression.brainimate');}}>Open expression stress demo</button>
      <button class="btn" disabled={busy} onclick={()=>{close();openExample('interpolation-pose.brainimate');}}>Open limb motion demo</button>
      <button class="btn" disabled={busy} onclick={()=>{close();openExample('interpolation-anime-walk.brainimate');}}>Open shaded walk study</button>
      <button class="btn" disabled={busy} onclick={()=>{close();openExample('interpolation-anime-run.brainimate');}}>Open running stress study</button>
      <button class="btn" disabled={busy} onclick={()=>{close();openExample('interpolation-anime-action.brainimate');}}>Open action stress study</button>
      <button class="btn" onclick={undo} disabled={busy || !$historyState.canUndo}>Undo</button>
      <button class="btn" onclick={redo} disabled={busy || !$historyState.canRedo}>Redo</button>
    </div>
    {#if layers.length}
      <div class="field"><span>Source sequence</span><SelectField label="Interpolation source" value={source?.id ?? ''} disabled={busy} options={layers.map(l=>({value:l.id,label:l.name + (!l.visible ? ' (hidden)' : '')}))} onchange={value=>{target=value;start=0;playing=false;}} /></div>
      <div class="field"><span>Batch budget</span><SelectField label="Batch budget" disabled={busy} value={sceneBatch?'phone':'standard'} options={[{value:'standard',label:'Standard · up to 24 generated frames'},{value:'phone',label:'Phone scene · 3–5 sources, Fast 256px, up to 32 generated'}]} onchange={v=>(sceneBatch=v==='phone')} /></div>
      <div class="settings">
        <div class="field"><span>Start artwork</span><SelectField label="Start artwork" disabled={busy} value={String(start)} options={(source?.keyframes.slice(0,-1) ?? []).map((k,i)=>({value:String(i),label:`${i+1}. ${k.label || k.items[0]?.name || 'Frame'}`}))} onchange={v=>(start=Number(v))} /></div>
        <div class="field"><span>Adjacent pairs</span><NumberField label="Adjacent pairs" disabled={busy} value={pairs} min={1} max={8} precision={0} onchange={v=>(pairs=v)} /></div>
        <div class="field"><span>In-betweens per pair</span><NumberField label="In-betweens per pair" disabled={busy} value={count} min={1} max={8} precision={0} onchange={v=>(count=v)} /></div>
      </div>
      <div class="settings">
        <div class="field"><span>Method</span><SelectField label="Interpolation method" disabled={busy} value={mode} options={[{value:'motion',label:'Aligned rigid motion'},{value:'flow',label:'Local pose flow · Experimental'},{value:'dissolve',label:'Dissolve comparison (ghosting risk)'}]} onchange={v=>(mode=v as typeof mode)} /></div>
        <div class="field"><span>Generated detail</span><SelectField label="Generated detail" disabled={busy} value={String(side)} options={[{value:'256',label:'Fast · up to 256px (phone default)'},{value:'512',label:'Clear · up to 512px (more memory)'}]} onchange={v=>(side=Number(v) as 256|512)} /></div>
        <div class="field"><span>Maximum movement</span><SelectField label="Maximum movement" disabled={busy} value={String(range)} options={[{value:'0.12',label:'Small · 12% of short side'},{value:'0.25',label:'Medium · 25%'},{value:'0.4',label:'Large · 40% (slower)'}]} onchange={v=>(range=Number(v))} /></div>
      </div>
      {#if mode==='flow'}
        <div class="field"><span>Source border handling</span><SelectField label="Source border handling" disabled={busy} value={background} options={[{value:'none',label:'Keep source rendering unchanged'},{value:'border',label:'Extend verified source border · Opt-in'}]} onchange={v=>(background=v as typeof background)} /></div>
        <p class="hint">Square images on a wide or tall scene can leave mixed opaque/transparent bars. Opt-in padding extends a verified flat source edge outside the transformed image, keeping originals and interior transparency. It does not remove detailed backgrounds. Generated copies can have an extended background; review edges and other layers.</p>
        <div class="field"><span>Local matching</span><SelectField label="Local matching" disabled={busy} value={flowQuality} options={[{value:'strict',label:'Strict · reject more uncertain motion'},{value:'balanced',label:'Balanced · allow more mismatch; inspect closely'}]} onchange={v=>(flowQuality=v as typeof flowQuality)} /></div>
        <div class="settings">
          <div class="field"><span>Region motion</span><SelectField label="Region motion" disabled={busy} value={poseModel} options={[{value:'standard',label:'Standard · Phase 3B'},{value:'wide',label:'Wide arcs · Opt-in prototype (up to 75°)'}]} onchange={v=>(poseModel=v as typeof poseModel)} /></div>
          <div class="field"><span>Crossing colors</span><SelectField label="Crossing colors" disabled={busy} value={overlap} options={[{value:'blend',label:'Standard coverage'},{value:'sharp',label:'Sharp ownership · Opt-in (no depth inference)'}]} onchange={v=>(overlap=v as typeof overlap)} /></div>
          <div class="field"><span>Unchanged detail lock</span><SelectField label="Unchanged detail lock" disabled={busy} value={String(detailLock)} options={[{value:'0',label:'Off'},{value:'0.25',label:'Top 25% · must match exactly'},{value:'0.4',label:'Top 40% · must match exactly'}]} onchange={v=>(detailLock=Number(v) as typeof detailLock)} /></div>
        </div>
        <p class="hint">Wide arcs require stricter shape overlap and estimate image-space pivots, not a skeleton. Sharp ownership avoids mixing crossing colors but can choose the wrong front limb. Detail lock keeps only unchanged foreground in the selected top area; moving faces are rejected, and a passing limb can still be occluded incorrectly. Review all frames.</p>
        <p class="hint">Tracks patches in both directions at up to 128px. Verified solid-color regions rotate as pieces to reduce tearing; other areas use local flow. Selects one source where warped colors disagree. Missing parts, repeated patterns and large pose changes can still fail or switch abruptly. There is no face detector.</p>
      {/if}
      <p class="hint">Controls are retained for this exact source in this browser tab, including reopening the same project. Different artwork/geometry starts with Strict matching and padding off. Settings are session preferences; generated previews remain transient.</p>
      <div class="field"><span>Result timing</span><SelectField label="Result timing" disabled={busy} value={timing} options={[{value:'keep',label:'Keep source endpoint times and total duration'},{value:'extend',label:'Extend result · add new ticks after source holds'}]} onchange={v=>(timing=v as typeof timing)} /></div>
      {#if planProblem}<p class="warning" role="status">{planProblem}</p>{#if planProblem.includes('Not enough held')}<button class="btn" disabled={busy} onclick={()=>{timing='extend';error='';}}>Use Extend result</button>{/if}{/if}
      {#if timing==='extend'}<p class="hint">Extend is selected: only the new result layer becomes longer when you Apply. The source timeline remains unchanged.</p>{/if}
      <p class="hint">Keep duration uses held scene ticks; each gap needs at least {count+1} ticks. Extend retains each source hold and adds {count} ticks per pair to the result only. Other layers and scene FPS keep their timing.</p>
      <p class="hint">Standard: up to 8 pairs / 24 generated frames; phone scene batch: 2–4 pairs / 32 generated frames at Fast 256px. Up to 8 in-betweens per pair. Existing source decode and generated-byte limits still apply. Single scene preview covers selected pairs only. PNG/JPEG, single-image frames only; no tweens, extra drawings or rig bindings. Originals retain full quality. Generated images are limited to {side}px on the long side.</p>
    {:else}
      <p>Import at least two drawings in Images, then return here to generate in-betweens.</p>
    {/if}
    {#if busy}<p role="status">{progress || 'Preparing local generation…'}</p>{/if}
    {#if error}<p class="error" role="alert">{error}</p>{/if}
    {#if notice}<p role="status">{notice}</p>{/if}
    {#if preview && pair}
      <section aria-label="In-between preview">
        <h3>Preview ready · {preview.pairs.reduce((n,p)=>n+p.frames.length,0)} generated frames · {preview.request.width} × {preview.request.height}</h3>
        <p class="hint">Generated in {(preview.elapsed/1000).toFixed(2)} seconds on this device.</p>
        {#if stale}<p class="warning" role="status">Document or settings changed. Generate again before applying.</p>{/if}
        {#if preview.pairs.length>1}<div class="field"><span>Preview scope</span><SelectField label="Preview scope" value={previewScope} options={[{value:'all',label:'All selected pairs · continuous sequence'},{value:'pair',label:'Selected pair only'}]} onchange={v=>{previewScope=v;tick=0;playing=false;}} /></div>{/if}
        <p class="hint">This preview: {steps.length} artwork frames, {(previewHolds.reduce((a,b)=>a+b,0)/preview.request.doc.fps).toFixed(3)} seconds at saved timing. Other layers are shown after Apply in the studio.</p>
        <div class="field"><span>Review pair</span><SelectField label="Review pair" value={String(selectedPair)} options={preview.pairs.map((p,i)=>({value:String(i),label:`Artwork ${p.index+1} → ${p.index+2}`}))} onchange={v=>{selectedPair=Number(v);previewScope='pair';tick=0;playing=false;reviewed=false;}} /></div>
        <div class="field"><span>Preview timing</span><SelectField label="Preview timing" value={previewTiming} options={[{value:'scene',label:`Scene rate · ${preview.request.doc.fps} FPS and result holds`},{value:'inspect',label:'Inspect slowly · 8 steps/sec'}]} onchange={v=>{playing=false;previewTiming=v;}} /></div>
        <PlaybackSpeed />
        <p class="hint">Speed changes preview playback only. Saved frame timing and export FPS stay unchanged.</p>
        <div class="preview"><img src={image} alt="In-between preview step {tick+1}" /></div>
        <div class="actions" role="group" aria-label="In-between preview controls">
          <button class="btn" onclick={()=>{playing=false;tick=Math.max(0,tick-1);}} disabled={tick===0}>Previous preview frame</button>
          <button class="btn" onclick={()=>(playing=!playing)}>{playing?'Pause preview':'Play preview'}</button>
          <button class="btn" onclick={()=>{playing=false;tick=Math.min(frames.length-1,tick+1);}} disabled={tick>=frames.length-1}>Next preview frame</button>
        </div>
        <input class="scrub" aria-label="Preview frame" type="range" min={0} max={frames.length-1} step={1} bind:value={tick} oninput={()=>{playing=false;}} />
        <p>{steps[tick]?.label} · {previewScope==='all'?'selected-sequence':'selected-pair'} loop{previewTiming==='scene' ? ' at scene rate with result holds' : ' at 8 steps/sec for inspection'}.</p>
        <p class="hint">Pixel match: {pair.match.reliable?'accepted':'uncertain'} · inspect eyes, mouth, outlines, background edges and motion. A pixel match cannot verify identity, anatomy or natural movement.</p>
        {#if pair.flow}<p class="hint">Local flow: {pair.flow.tracks}/{pair.flow.candidates} tracks accepted · {pair.flow.regions ?? 0} matched regions · {(100*pair.flow.coverage).toFixed(1)}% foreground supported. Inspect every frame for gaps, overlap and midpoint switches; these numbers do not certify anatomy.</p>{/if}
        {#if preview.request.options.mode==='dissolve'}<p class="warning">Dissolve blends poses and can create duplicate eyes, mouths or limbs. This comparison does not estimate motion.</p>{/if}
        <label class="review"><input type="checkbox" bind:checked={reviewed} /> I reviewed every generated frame for ghosting and shape changes.</label>
        <button class="btn primary" onclick={apply} disabled={stale || !reviewed || busy}>Apply result layer</button>
        <p class="hint">Adds a new editable sequence and hides the source layer. Originals and source assets are kept. One Undo removes the result and restores the source; all existing exporters work on the new normal frames.</p>
      </section>
    {/if}
  </div>
  {#snippet footer()}
    {#if busy}<button class="btn primary" onclick={cancel}>Cancel generation</button>
    {:else}<button class="btn primary" onclick={generate} disabled={!source || (source?.keyframes.length ?? 0)<2}>Generate preview</button>{/if}
    <button class="btn" onclick={close}>View studio</button>
  {/snippet}
</Dialog>

<style>
  .interpolation { display:flex; flex-direction:column; gap:12px; font-size:14px; line-height:1.5; }
  .interpolation :global(select), .interpolation :global(.number), .interpolation :global(.number-input) { min-height:44px; font-size:16px; }
  .interpolation :global(select) { background-position:calc(100% - 10px) 20px,calc(100% - 6px) 20px; }
  .settings { display:flex; flex-wrap:wrap; gap:12px; }
  .field { flex:1; min-width:140px; display:flex; flex-direction:column; gap:5px; }
  .actions { display:flex; flex-wrap:wrap; gap:6px; }
  .btn { min-width:44px; min-height:44px; padding:8px 12px; border:1px solid var(--border); background:var(--bg-elevated); font-size:14px; }
  .btn.primary { background:var(--accent); color:#111; }
  .btn:disabled { opacity:.4; }
  .warning { padding:10px; border:1px solid var(--warning); color:var(--warning); }
  .hint { color:var(--text-secondary); font-size:13px; }
  .error { border:1px solid var(--error); color:var(--error); padding:10px; }
  .preview { height:240px; background:repeating-conic-gradient(#777 0 25%,#bbb 0 50%) 0 0/20px 20px; display:flex; align-items:center; justify-content:center; margin:10px 0; }
  .preview img { max-width:100%; max-height:100%; object-fit:contain; }
  .scrub { width:100%; min-height:44px; }
  .review { display:flex; align-items:center; gap:10px; margin:12px 0; }
  .review input { width:24px; height:24px; flex-shrink:0; }
  h3 { font-size:16px; margin:10px 0; }
  @media(max-width:480px) { .preview { height:200px; } }
</style>
