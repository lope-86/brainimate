<script lang="ts">
  import { recoveryStatus } from '$lib/io/autosave';
  import { dialog } from '$lib/stores/app';
  import { docVersion } from '$lib/editor/editor';
  let {showAction=true}:{showAction?:boolean}=$props();
</script>
<div class="recovery" aria-label="Browser recovery status">
  <p role="status">{$recoveryStatus.state==='ready'&&$recoveryStatus.revision!==$docVersion ? 'New committed edits are waiting for a browser copy.' : $recoveryStatus.message}{#if $recoveryStatus.time} · {new Date($recoveryStatus.time).toLocaleTimeString()}{/if}</p>
  {#if showAction}<button onclick={()=>dialog.set({kind:'recovery'})}>Recovery copies…</button>{/if}
</div>
<style>
 .recovery {display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:8px;border:1px solid var(--border);font-size:13px;line-height:1.5;}
 p {flex:1;min-width:150px;}
 button {min-width:44px;min-height:44px;padding:8px;border:1px solid var(--border);white-space:nowrap;}
</style>
