<script lang="ts">
  import { onDestroy } from 'svelte';
  import { get } from 'svelte/store';
  import Dialog from '../Dialog.svelte';
  import SelectField from '../SelectField.svelte';
  import NumberField from '../NumberField.svelte';
  import PlaybackSpeed from '../PlaybackSpeed.svelte';
  import { activeLayer, dialog, frame, playing } from '$lib/stores/app';
  import { preferences, setGroup } from '$lib/stores/preferences';
  import { docVersion, editor, historyState } from '$lib/editor/editor';
  import { documentSessionToken } from '$lib/io/files';
  import { pickFiles } from '$lib/editor/importer';
  import { numericalOrder, prepareSequence, SEQUENCE_ACCEPT, type SequenceImage } from '$lib/io/image-sequence';
  import { ARTWORK_FPS, exposures } from '$lib/anim/image-sequence';
  import { keyframeIndexAt } from '$lib/render/frame';
  import { editableSequence, editArtwork, focusArtwork, placeSequence, type ArtworkEdit } from '$lib/editor/image-sequence';
  import { goToFrame, pause } from '$lib/anim/playback';
  import { redo, toggleOnion, togglePlay, undo } from '$lib/editor/commands';

  let { onclose }: { onclose: () => void } = $props();
  let target = $state(get(activeLayer) ?? 'new');
  let pending = $state<SequenceImage[]>([]);
  let artworkFps = $state(12);
  let sceneFps = $state(Number.isInteger(editor.doc.fps) && editor.doc.fps >= 12 ? editor.doc.fps : 24);
  let fit = $state(true);
  let busy = $state(false);
  let progress = $state('');
  let errors = $state<string[]>([]);
  let notice = $state('');
  let pendingSession = documentSessionToken();
  let controller: AbortController | null = null;

  const docFps = $derived.by(() => { void $docVersion; return editor.doc.fps; });
  const layers = $derived.by(() => {
    void $docVersion;
    return editor.doc.layers.filter((layer) => layer.type === 'normal' && layer.imageSequence?.version === 1);
  });
  const layer = $derived(layers.find((item) => item.id === target));
  const rows = $derived(layer ? exposures(layer) : []);
  const at = $derived(layer ? Math.max(0, keyframeIndexAt(layer, $frame)) : 0);
  const locked = $derived.by(() => { void $docVersion; return layer ? !editableSequence(layer) : false; });
  const destinations = $derived([{ value: 'new', label: 'New image sequence layer' }, ...layers.map((item) => ({ value: item.id, label: item.name }))]);
  const sceneOptions = $derived([...new Set([12, 24, 30, docFps])].sort((a, b) => a - b).map((value) => ({ value: String(value), label: `${value} FPS` })));

  function movePending(index: number, to: number) {
    const copy = [...pending];
    copy.splice(to, 0, copy.splice(index, 1)[0]);
    pending = copy;
  }

  async function choose() {
    if (busy) return;
    pause();
    const token = documentSessionToken();
    controller = new AbortController();
    const signal = controller.signal;
    busy = true;
    errors = [];
    notice = '';
    progress = 'Choose PNG or JPEG artwork…';
    try {
      const files = await pickFiles(SEQUENCE_ACCEPT, true);
      if (!files.length || signal.aborted) return;
      const result = await prepareSequence(files, { signal, onprogress: (done, total) => { progress = `Reading ${done} of ${total} images…`; } });
      if (signal.aborted) return;
      if (documentSessionToken() !== token) throw new Error('Another document is open. Choose the images again for this document.');
      pending = result.images;
      pendingSession = token;
      errors = result.errors;
      notice = result.images.length ? `${result.images.length} images ready in numerical filename order. Review or reorder them before placement.` : 'No readable PNG or JPEG images were selected.';
    } catch (error) {
      if (!signal.aborted) errors = [error instanceof Error ? error.message : 'Could not read these images.'];
    } finally {
      busy = false;
      controller = null;
      progress = '';
    }
  }

  function place() {
    errors = [];
    try {
      if (pendingSession !== documentSessionToken()) throw new Error('Another document is open. Choose the images again before placement.');
      if (!pending.length) return;
      const count = pending.length;
      target = placeSequence(pending, { artworkFps, sceneFps, fit, target: layer?.id });
      pending = [];
      notice = `${count} artwork frames placed on the timeline. Set individual holds below, or preview the scene.`;
    } catch (error) { errors = [error instanceof Error ? error.message : 'Could not place the sequence.']; }
  }

  function change(index: number, edit: ArtworkEdit) {
    if (!layer) return;
    errors = [];
    try { editArtwork(layer.id, index, edit); }
    catch (error) { errors = [error instanceof Error ? error.message : 'Could not edit this frame.']; }
  }

  function close() {
    controller?.abort();
    pause();
    onclose();
  }
  onDestroy(() => { controller?.abort(); pause(); });

  // thumbnails refer to the same original asset as the stage; they never create a resized source
  function thumbnail(index: number): string | null {
    void $docVersion;
    const image = rows[index]?.key.items.find((item) => item.type === 'image');
    return image?.type === 'image' ? editor.doc.assets[image.asset]?.data ?? null : null;
  }
</script>

<Dialog title="Image sequence animation" description="Import PNG/JPEG artwork, arrange it, and animate it locally. Your files stay in this browser." width={760} onclose={close}>
 <button style="min-height:44px;padding:10px 14px;margin:8px 0" onclick={()=>dialog.set({kind:'rig-library'})}>Universal rig library…</button>
 <button style="min-height:44px;padding:10px 14px;margin:8px 0" onclick={()=>dialog.set({kind:'character-preparation'})}>Character preparation…</button>
  <button style="min-height:44px;padding:10px 14px;margin:8px 0" onclick={()=>dialog.set({kind:'drawing-studio'})}>Drawn animation studio…</button>
  <div class="sequence">
    <div class="actions">
      <button class="btn primary" onclick={choose} disabled={busy}>Choose images</button>
      <button class="btn" onclick={()=>{pause();dialog.set({kind:'interpolation',layerId:layer?.id});}} disabled={busy}>Local in-betweens…</button>
      <button class="btn" disabled={busy} onclick={()=>dialog.set({kind:'character-studio'})}>Character studio…</button>
      <button class="btn" disabled={busy} onclick={()=>dialog.set({kind:'pro-studio'})}>Pro Mode…</button>
      <button class="btn" disabled={busy} onclick={()=>dialog.set({kind:'director-studio'})}>Director Mode…</button>
      <button class="btn" disabled={busy} onclick={()=>dialog.set({kind:'episode-studio'})}>Episode studio…</button>
      <button class="btn" disabled={busy} onclick={()=>dialog.set({kind:'automation-studio'})}>Automation studio…</button>
      <button class="btn" disabled={busy} onclick={()=>dialog.set({kind:'app-setup'})}>Install / app status…</button>
      {#if busy}<button class="btn" onclick={() => controller?.abort()}>Cancel loading</button>{/if}
      <button class="btn" onclick={undo} disabled={!$historyState.canUndo || busy}>Undo</button>
      <button class="btn" onclick={redo} disabled={!$historyState.canRedo || busy}>Redo</button>
    </div>
    <p class="hint">Choose multiple files from Files or Photos. PNG/JPEG only; up to 120 images, 64 MiB and a 32-megapixel decoded budget per batch. Originals and PNG transparency are retained.</p>
    {#if busy}<p role="status">{progress}</p>{/if}
    {#if notice}<p role="status">{notice}</p>{/if}
    {#if errors.length}
      <div class="errors" role="alert">
        {#each errors as error}<p>{error}</p>{/each}
      </div>
    {/if}
    <div class="setting"><span>Sequence layer</span><SelectField label="Sequence layer" value={layer?.id ?? 'new'} options={destinations} onchange={(value) => { pause(); target = value; if (layer) focusArtwork(layer.id, 0); }} /></div>

    {#if pending.length}
      <section aria-label="Pending image sequence">
        <h3>{pending.length} images ready</h3>
        <div class="settings">
          <div class="setting"><span>Artwork FPS</span><SelectField label="Artwork FPS" value={String(artworkFps)} options={ARTWORK_FPS.map((fps) => ({ value: String(fps), label: `${fps} artwork / sec` }))} onchange={(value) => { artworkFps = Number(value); sceneFps = Math.max(sceneFps, artworkFps); }} /></div>
          <div class="setting"><span>Scene FPS</span><SelectField label="Scene FPS" value={String(sceneFps)} options={sceneOptions} onchange={(value) => { sceneFps = Number(value); }} /></div>
        </div>
        <p class="hint">Scene FPS applies to every layer. Artwork defaults to 12 drawings per second; higher scene rates use repeated timeline frames as holds. Scene FPS must be at least Artwork FPS.</p>
        {#if sceneFps !== docFps}<p class="warning">Placement changes the scene from {docFps} to {sceneFps} FPS for all layers. Undo restores the previous rate.</p>{/if}
        <label class="check"><input type="checkbox" bind:checked={fit} /> Fit images within the current canvas (keep original files)</label>
        <div class="actions"><button class="btn" onclick={() => (pending = numericalOrder(pending))}>Sort filenames</button><button class="btn" onclick={() => (pending = [])}>Clear pending images</button></div>
        <ol class="frame-list" aria-label="Pending images">
          {#each pending as image, index (image.id)}
            <li class="artwork">
              <img class="thumb" src={image.data} alt="" loading="lazy" />
              <span class="name">{index + 1}. {image.name}<small>{image.width} × {image.height}</small></span>
              <div class="row-actions">
                <button class="btn" aria-label="Move pending image {index + 1} earlier" disabled={index === 0} onclick={() => movePending(index, index - 1)}>Earlier</button>
                <button class="btn" aria-label="Move pending image {index + 1} later" disabled={index === pending.length - 1} onclick={() => movePending(index, index + 1)}>Later</button>
                <button class="btn" aria-label="Remove pending image {index + 1}" onclick={() => (pending = pending.filter((_, i) => i !== index))}>Remove</button>
              </div>
            </li>
          {/each}
        </ol>
        <button class="btn primary" onclick={place} disabled={busy || locked}>Place {pending.length} images on timeline</button>
        <p class="hint">Placement adds a scene layer or appends to the chosen sequence. Existing artwork is retained. Export resolution and format can change output quality; the project keeps the source files.</p>
      </section>
    {/if}

    {#if layer}
      {@const previewSource = thumbnail(at)}
      <section aria-label="Artwork frames">
        <h3>{layer.name}: {rows.length} artwork frames · {(layer.length / docFps).toFixed(2)} seconds</h3>
        {#if locked}<p class="warning">This layer or its folder is locked. Unlock it in the timeline to edit frames.</p>{/if}
        <div class="preview">
          {#if previewSource}<img src={previewSource} alt="Artwork {at + 1} preview" />{:else}<span>Blank or non-image frame</span>{/if}
          {#if $preferences.timeline.onion && !$playing}
            {#if at > 0 && thumbnail(at - 1)}<img class="ghost before" src={thumbnail(at - 1)} alt="Previous artwork onion ghost" />{/if}
            {#if at + 1 < rows.length && thumbnail(at + 1)}<img class="ghost after" src={thumbnail(at + 1)} alt="Next artwork onion ghost" />{/if}
          {/if}
        </div>
        <div class="actions" role="group" aria-label="Sequence playback">
          <button class="btn" aria-label="Previous artwork" onclick={() => focusArtwork(layer.id, at - 1)} disabled={at === 0}>Previous</button>
          <button class="btn primary" aria-label={$playing ? 'Pause sequence' : 'Play sequence'} onclick={() => { if (get(activeLayer) !== layer.id || editor.editing()) focusArtwork(layer.id, at); togglePlay(); }}>{$playing ? 'Pause' : 'Play'}</button>
          <button class="btn" aria-label="Next artwork" onclick={() => focusArtwork(layer.id, at + 1)} disabled={at >= rows.length - 1}>Next</button>
          <button class="btn" aria-label="Previous scene frame" disabled={$frame === 0} onclick={() => goToFrame($frame - 1)}>−1 frame</button>
          <button class="btn" aria-label="Next scene frame" disabled={$frame >= editor.length() - 1} onclick={() => goToFrame($frame + 1)}>+1 frame</button>
          <button class="btn" aria-pressed={$preferences.timeline.loop} onclick={() => setGroup('timeline', { loop: !$preferences.timeline.loop })}>Loop</button>
          <button class="btn" aria-pressed={$preferences.timeline.onion} onclick={toggleOnion}>Onion skin</button>
          <PlaybackSpeed />
        </div>
        <p class="hint">Artwork {at + 1} of {rows.length} · scene frame {$frame + 1} at {docFps} FPS. This preview compares source artwork with adjacent onion ghosts, including opaque JPEGs. Preview scene to see placement, edits and all layers on the stage.</p>
        <ol class="frame-list" aria-label="Placed artwork">
          {#each rows as row, index (row.key.frame)}
            {@const source = thumbnail(index)}
            <li class="artwork" class:current={index === at}>
              <button class="pick" aria-label="Select artwork {index + 1}" onclick={() => focusArtwork(layer.id, index)}>
                {#if source}<img class="thumb" src={source} alt="" loading="lazy" />{/if}
                <span class="name">{index + 1}. {row.key.label || row.key.items[0]?.name || 'Blank frame'}<small>Scene frame {row.key.frame + 1}</small></span>
              </button>
              <div class="hold"><span>Hold (frames)</span><NumberField disabled={locked} value={row.ticks} min={1} max={9999} precision={0} label="Hold for artwork {index + 1}" onchange={(ticks) => change(index, { kind: 'hold', ticks })} /></div>
              <div class="row-actions">
                <button class="btn" aria-label="Move artwork {index + 1} earlier" disabled={locked || index === 0} onclick={() => change(index, { kind: 'move', to: index - 1 })}>Earlier</button>
                <button class="btn" aria-label="Move artwork {index + 1} later" disabled={locked || index === rows.length - 1} onclick={() => change(index, { kind: 'move', to: index + 1 })}>Later</button>
                <button class="btn" aria-label="Duplicate artwork {index + 1}" disabled={locked} onclick={() => change(index, { kind: 'duplicate' })}>Duplicate</button>
                <button class="btn" aria-label="Delete artwork {index + 1}" disabled={locked} onclick={() => change(index, { kind: 'delete' })}>Delete</button>
              </div>
            </li>
          {/each}
        </ol>
      </section>
    {:else if !pending.length && !busy}
      <p class="empty">Choose a batch of artwork to start a sequence, or select an existing image sequence layer above.</p>
    {/if}
  </div>
  {#snippet footer()}
    <button class="btn" onclick={close}>Close</button>
    <button class="btn primary" onclick={close}>Preview scene</button>
  {/snippet}
</Dialog>

<style>
  .sequence { display: flex; flex-direction: column; gap: 12px; }
  h3 { font-size: 15px; margin: 8px 0; }
  .hint, small { font-size: 12px; color: var(--text-secondary); line-height: 1.5; }
  .actions, .row-actions { display: flex; flex-wrap: wrap; gap: 6px; }
  .btn { min-height: 44px; min-width: 44px; padding: 8px 12px; border: 1px solid var(--border); background: var(--bg-elevated); font-size: 13px; }
  .btn:disabled { opacity: 0.4; cursor: default; }
  .btn.primary { background: var(--accent); color: #111; }
  .btn:hover:not(:disabled) { border-color: var(--accent); }
  .setting { display: flex; flex-direction: column; gap: 5px; flex: 1; min-width: 120px; font-size: 13px; }
  .settings { display: flex; flex-wrap: wrap; gap: 12px; }
  .check { display: flex; align-items: center; gap: 10px; margin: 12px 0; }
  .check input { width: 24px; height: 24px; }
  .frame-list { list-style: none; margin: 10px 0; max-height: 300px; overflow-y: auto; overscroll-behavior: contain; }
  .artwork { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 8px; border: 1px solid var(--border); margin-bottom: 6px; }
  .artwork.current { border-color: var(--accent); }
  .name { min-width: 0; flex: 1; overflow-wrap: anywhere; font-size: 13px; text-align: left; }
  .name small { display: block; }
  .thumb { width: 56px; height: 56px; object-fit: contain; background: repeating-conic-gradient(#777 0 25%, #bbb 0 50%) 0 0 / 12px 12px; }
  .pick { display: flex; align-items: center; gap: 8px; flex: 1; min-width: 140px; min-height: 56px; }
  .hold { width: 120px; font-size: 12px; }
  .hold span { display: block; margin-bottom: 3px; }
  .row-actions { width: 100%; }
  .preview { position: relative; height: 180px; display: flex; align-items: center; justify-content: center; background: repeating-conic-gradient(#777 0 25%, #bbb 0 50%) 0 0 / 20px 20px; }
  .preview img { width: 100%; height: 100%; object-fit: contain; }
  .preview .ghost { position: absolute; inset: 0; opacity: 0.25; pointer-events: none; }
  .errors { padding: 10px; border: 1px solid var(--error); color: var(--error); font-size: 13px; }
  .warning { color: var(--warning); font-size: 13px; }
  .empty { padding: 16px 0; color: var(--text-secondary); }
  @media (max-width: 480px) { .frame-list { max-height: 220px; } .preview { position: relative; height: 140px; } }
</style>
