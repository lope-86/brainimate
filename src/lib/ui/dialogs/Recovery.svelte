<script lang="ts">
 import { onMount } from 'svelte';
 import Dialog from '../Dialog.svelte';
 import RecoveryStatus from '../RecoveryStatus.svelte';
 import { listRecovery,takeSnapshot,type Snapshot } from '$lib/io/autosave';
 import { confirmDiscard,restoreAutosave } from '$lib/io/files';
 import { saveAs } from '$lib/io/files';
 import {downloadRecoveryBackup} from '$lib/io/recovery-backup';
 let {onclose}:{onclose:()=>void}=$props();
 let copies=$state<Snapshot[]>([]),busy=$state(false),error=$state(''),status=$state('');
 async function refresh(){try{copies=await listRecovery();}catch{error='Browser copies could not be read. Download a project copy.';}}
 async function keep(){busy=true;error='';try{await takeSnapshot(true);await refresh();}catch{error='The browser copy failed. Download your project.';}finally{busy=false;}}
 async function backup(copy:Snapshot){busy=true;error='';try{status=await downloadRecoveryBackup(copy);}catch(e){error=(e as Error).message;}finally{busy=false;}}
 onMount(()=>{void refresh();});
</script>
<Dialog title="Browser recovery" description="Local checkpoint copies of committed projects. Generated previews are not stored until applied." width={680} {onclose}>
 <RecoveryStatus showAction={false} />
 <p>At most five revision copies are kept in this browser. Storage can be evicted, fail or be removed in private browsing; a current copy is not a permanent backup. An immediate OS kill can occur before a pending write completes.</p>
 <div class="actions"><button onclick={keep} disabled={busy}>{busy?'Writing browser copy…':'Keep browser copy now'}</button><button onclick={()=>void saveAs()}>Save project copy</button></div>
 {#if status}<p role="status">{status}</p>{/if}
 {#if error}<p role="alert">{error}</p>{/if}
 {#if !copies.length}<p>No browser recovery copies are available.</p>{/if}
 <ul aria-label="Recovery copies">{#each copies as copy (copy.id??copy.time)}<li><span><strong>{copy.name}</strong><br />{new Date(copy.time).toLocaleString()}</span><div class="copy-actions"><button disabled={busy} aria-label="Download browser backup {copy.name}" onclick={()=>void backup(copy)}>Download backup</button><button disabled={busy} aria-label="Restore browser copy {copy.name}" onclick={()=>confirmDiscard(()=>void restoreAutosave(copy),'Restore this browser copy')}>Restore copy</button></div></li>{/each}</ul>
 {#snippet footer()}<button onclick={onclose}>Close</button>{/snippet}
</Dialog>
<style>
 p {font-size:14px;line-height:1.5;margin:12px 0;}
 .actions {display:flex;gap:8px;flex-wrap:wrap;}
 button {min-height:44px;min-width:44px;padding:8px 12px;border:1px solid var(--border);font-size:14px;}
 ul {list-style:none;padding:0;}li{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin:10px 0;padding:8px;border:1px solid var(--border);font-size:14px;overflow-wrap:anywhere;}
 .copy-actions{display:flex;gap:8px;flex-wrap:wrap}li>span{flex:1;min-width:140px}
</style>
