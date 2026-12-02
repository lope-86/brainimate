<script lang="ts">
  import SelectField from './SelectField.svelte';
  import { playbackSpeed } from '$lib/stores/app';
  import { PLAYBACK_SPEEDS, setPlaybackSpeed } from '$lib/anim/playback';
</script>
<div class="playback-speed" title="Preview only; saved timing and export FPS stay unchanged">
  <span>Speed</span>
  <SelectField label="Playback speed" value={String($playbackSpeed)} options={PLAYBACK_SPEEDS.map(n=>({value:String(n),label:`${n}×`}))} onchange={v=>setPlaybackSpeed(Number(v))} />
</div>
<style>
  .playback-speed { display:flex; align-items:center; gap:6px; min-width:118px; }
  span { font-size:13px; }
  .playback-speed :global(select) { min-height:32px; font-size:14px; }
  @media (pointer:coarse), (max-width:900px) {
    .playback-speed :global(select) { min-height:44px; font-size:16px; background-position:calc(100% - 10px) 20px,calc(100% - 6px) 20px; }
  }
</style>
