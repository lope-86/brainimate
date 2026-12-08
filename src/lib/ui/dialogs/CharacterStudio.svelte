<script lang="ts">
 import {pauseWhenHidden} from '$lib/pwa/lifecycle';
 import {onMount,onDestroy} from 'svelte';
 import Dialog from '../Dialog.svelte';
 import SelectField from '../SelectField.svelte';
 import NumberField from '../NumberField.svelte';
 import PlaybackSpeed from '../PlaybackSpeed.svelte';
 import RecoveryStatus from '../RecoveryStatus.svelte';
 import {dialog,activeLayer,frame,playbackSpeed} from '$lib/stores/app';
 import {docVersion,editor,historyState} from '$lib/editor/editor';
 import {undo,redo} from '$lib/editor/commands';
 import {pause} from '$lib/anim/playback';
 import {poseAt} from '$lib/render/frame';
 import {poseOf,tipOf,worldMatrices} from '$lib/rig/bones';
 import {CHARACTER_ROLES,characterLayers,defaultJointLimit,limbChain} from '$lib/rig/character';
 import {MOTION_STUDIES,planCharacterMotion,type CharacterMotionOptions} from '$lib/rig/character-motion';
 import type {CharacterRole} from '$lib/core/types';
 import {addCharacterDemo,configureCharacter,mapCharacterRole,setCharacterLimit,poseCharacterJoint,poseCharacterIK,addCharacterPoseKey,saveCharacterProfile,insertCharacterProfile,captureCharacterMotion,generateCharacterPreview,currentCharacterMotion,applyCharacterPreview,type CharacterPreview} from '$lib/editor/characters';
 import {chooseCharacterProfile,downloadCharacterProfile} from '$lib/io/character-profiles';
 import {prepareCharacterRenderer} from '$lib/io/character-render';
 import {checkpointCommitted} from '$lib/io/autosave';
 import type {FrameCanvas} from '$lib/io/render';
 let {onclose}:{onclose:()=>void}=$props();
 let target=$state(''),profileId=$state(''),name=$state('My character'),fit=$state(true),offsetX=$state(0),offsetY=$state(0);
 let role=$state<CharacterRole>('head'),jointId=$state(''),jointAngle=$state(0),rootX=$state(0),rootY=$state(0),limitMin=$state(-35),limitMax=$state(35);
 let limb=$state('ArmR'),ikX=$state(0),ikY=$state(0);
 let kind=$state<CharacterMotionOptions['kind']>('walk'),duration=$state(2),cycles=$state(2),strength=$state(.6),step=$state<1|2|4>(2),travel=$state(false),from=$state(0),to=$state(24),ease=$state<'linear'|'inout'>('inout');
 let busy=$state(false),progress=$state(''),error=$state(''),notice=$state(''),renderError=$state(''),reviewed=$state(false),preview=$state.raw<CharacterPreview|null>(null);
 let tick=$state(0),playing=$state(false),loop=$state(true),canvas=$state<HTMLCanvasElement|null>(null),renderer=$state.raw<FrameCanvas|null>(null);
 let controller:AbortController|null=null,job=0;
 const rigs=$derived.by(()=>{void $docVersion;return editor.doc.layers.filter(l=>l.type==='rig'&&l.bones.length);});
 const source=$derived(rigs.find(l=>l.id===target)??rigs.find(l=>l.id===$activeLayer)??[...rigs].reverse().find(l=>l.visible)??rigs[0]);
 const profiles=$derived.by(()=>{void $docVersion;return Object.values(editor.doc.symbols).filter(s=>s.character?.version===1);});
 const selectedProfile=$derived(profiles.find(s=>s.id===profileId)??profiles.at(-1));
 const joint=$derived(source?.bones.find(b=>b.id===jointId)??source?.bones.find(b=>b.id===source.character?.roles.head)??source?.bones[0]);
 const options:CharacterMotionOptions=$derived({kind,duration,cycles,strength,step,travel,from,to,ease});
 const stale=$derived.by(()=>{void $docVersion;return !!preview&&(!currentCharacterMotion(preview.request)||preview.request.rigId!==source?.id||JSON.stringify(preview.request.options)!==JSON.stringify(options));});
 const problem=$derived.by(()=>{void $docVersion;if(!source?.character)return '';try{planCharacterMotion(editor.doc,source.id,options);return '';}catch(e){return e instanceof Error?e.message:'Check character settings.';}});
 const frameCount=$derived(preview?preview.take.plan.to-preview.take.plan.from+1:1);
 $effect(()=>{void $docVersion;void $frame;if(!source||!joint)return;const p=poseOf(poseAt(source,$frame),joint.id),limit=source.character?.limits[joint.id]??defaultJointLimit();jointAngle=p.rotation*180/Math.PI;rootX=p.x;rootY=p.y;limitMin=limit.min*180/Math.PI;limitMax=limit.max*180/Math.PI;});
 $effect(()=>{void $docVersion;void $frame;if(!source?.character)return;try{const part=limb.startsWith('Arm')?'Arm':'Leg',side=limb.endsWith('L')?'L':'R',{lower}=limbChain(source,part,side),p=tipOf(worldMatrices(source.bones,poseAt(source,$frame)).get(lower.id)!,lower);ikX=p.x;ikY=p.y;}catch{/* role mapping is allowed before a full limb exists */}});
 $effect(()=>{
  void $docVersion;const p=preview,s=source;renderer=null;renderError='';if(!s?.character&&!p)return;
  const abort=new AbortController();
  try{const doc=p?p.request.doc:editor.doc,layers=p?p.take.layers:characterLayers(doc,s!.id);void prepareCharacterRenderer(doc,layers,abort.signal,()=>editor.doc.symbols).then(value=>{if(!abort.signal.aborted)renderer=value;}).catch(e=>{if(!abort.signal.aborted)renderError=e instanceof Error?e.message:'Could not draw the character.';});}catch(e){renderError=e instanceof Error?e.message:'Map the character roles first.';}
  return()=>abort.abort();
 });
 $effect(()=>{if(!renderer||!canvas)return;void $frame;const ctx=canvas.getContext('2d');if(!ctx)return;canvas.width=renderer.width;canvas.height=renderer.height;try{renderer.draw(preview?preview.take.plan.from+Math.min(tick,frameCount-1):$frame);ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(renderer.canvas,0,0);}catch(e){renderError=e instanceof Error?e.message:'Could not draw this pose.';}});
 $effect(()=>{if(!playing||!preview)return;const at=tick,delay=1000/preview.request.doc.fps/$playbackSpeed;const timer=setTimeout(()=>{if(at+1>=frameCount){if(loop)tick=0;else playing=false;}else tick=at+1;},Math.max(8,delay));return()=>clearTimeout(timer);});
 function act(work:()=>void){error='';playing=false;try{work();}catch(e){error=e instanceof Error?e.message:'Character command failed.';}}
 async function generate(){if(!source||busy)return;pause();playing=false;reviewed=false;error='';notice='';preview=null;const id=++job;controller=new AbortController();const signal=controller.signal;busy=true;
  try{const request=captureCharacterMotion(source.id,options);progress='Checkpointing committed edits; generated previews remain transient…';await checkpointCommitted();if(signal.aborted)return;const result=await generateCharacterPreview(request,signal,(done,total,stage)=>{if(id===job)progress=`${stage} · ${done}/${total}`;});if(!signal.aborted&&id===job){preview=result;tick=0;}}
  catch(e){if(!signal.aborted&&id===job)error=e instanceof Error?e.message:'Character generation failed.';}finally{if(id===job){busy=false;controller=null;progress='';}}
 }
 function cancel(){controller?.abort();controller=null;job++;busy=false;progress='';playing=false;notice='Cancelled. No generated poses, layers or artwork were applied.';}
 async function importProfile(){if(busy)return;const id=++job;controller=new AbortController();busy=true;error='';progress='Choose a saved character .brainimate or ZIP profile…';try{const imported=await chooseCharacterProfile(controller.signal);if(id===job){profileId=imported;notice='Profile imported into this project’s local library. Save the project to retain it.';}}catch(e){if(id===job)error=e instanceof Error?e.message:'Could not import profile.';}finally{if(id===job){busy=false;controller=null;progress='';}}}
 async function download(){if(!selectedProfile||busy)return;busy=true;error='';try{await downloadCharacterProfile(selectedProfile.id);notice='Profile file handed to the save/download system. Confirm it completed in Files or Downloads.';}catch(e){error=e instanceof Error?e.message:'Profile download failed.';}finally{busy=false;}}
 function apply(){if(!preview||stale||!reviewed)return;act(()=>{target=applyCharacterPreview(preview!);preview=null;reviewed=false;notice='Applied an editable take; original character layers are kept and hidden. One Undo restores them. Wait for a current recovery copy or download the project.';});}
 function close(){controller?.abort();job++;playing=false;onclose();}onDestroy(()=>{controller?.abort();job++;});
 onMount(()=>pauseWhenHidden(()=>{playing=false;}));
</script>
<Dialog title="Character studio · Phase 4A" description="Reusable native rigs and editable cutout motion studies. Everything stays on this device." width={880} onclose={close}>
 <button style="min-height:44px;padding:10px 14px;margin:8px 0" onclick={()=>dialog.set({kind:'rig-library'})}>Universal rig library…</button>
 <button style="min-height:44px;padding:10px 14px;margin:8px 0" onclick={()=>dialog.set({kind:'character-preparation'})}>Character preparation…</button>
 <div class="studio">
  <p class="note">Procedural 2D studies require artist review. They do not infer hidden anatomy, new facial views or fabric motion. Camera, audio and episode tools are later subphases; physical device acceptance is deferred to the consolidated pre-release.</p>
  <RecoveryStatus />
  <button disabled={busy} onclick={()=>dialog.set({kind:'pro-studio'})}>Pro Mode…</button>
  <div class="actions"><button disabled={busy} onclick={()=>act(()=>{target=addCharacterDemo();notice='Added an original MIT vector character; existing scene contents are retained.';})}>Add original character study</button><button disabled={busy} onclick={importProfile}>Import character profile…</button><button disabled={busy||!$historyState.canUndo} onclick={()=>act(undo)}>Undo</button><button disabled={busy||!$historyState.canRedo} onclick={()=>act(redo)}>Redo</button></div>
  <section aria-label="Saved character profiles">
   <h3>Reusable profiles</h3>
   <p class="hint">Profiles contain editable rig/artwork and native pose keys in this project’s symbol library. Download a profile to reuse in another project. Original image bytes are retained. Use separately prepared cutouts; a flat anime image is not automatically segmented.</p>
   <div class="fields"><label>Profile name<input aria-label="Character profile name" maxlength="80" bind:value={name} disabled={busy}/></label><button disabled={busy||!source?.character} onclick={()=>act(()=>{profileId=saveCharacterProfile(source!.id,name);notice='Saved a reusable profile in this project. Save/download the project for a durable copy.';})}>Save character profile</button></div>
   {#if profiles.length}<label>Saved profile<SelectField label="Saved character profile" disabled={busy} value={selectedProfile?.id??''} options={profiles.map(s=>({value:s.id,label:s.name}))} onchange={v=>(profileId=v)}/></label>
    <div class="fields"><label>Offset X<NumberField label="Character offset X" disabled={busy} value={offsetX} precision={1} onchange={v=>(offsetX=v)}/></label><label>Offset Y<NumberField label="Character offset Y" disabled={busy} value={offsetY} precision={1} onchange={v=>(offsetY=v)}/></label></div>
    <label class="check"><input type="checkbox" bind:checked={fit} disabled={busy}/>Fit saved scene size to this scene using uniform transforms</label>
    <div class="actions"><button disabled={busy} onclick={()=>act(()=>{target=insertCharacterProfile(selectedProfile!.id,{x:offsetX,y:offsetY},fit);notice='Inserted an independent editable copy with fresh bone/item/layer IDs.';})}>Insert editable character</button><button disabled={busy} onclick={download}>Download character profile</button></div>
   {:else}<p class="hint">No saved character profiles in this project yet.</p>{/if}
  </section>
  {#if source}
   <label>Character rig<SelectField label="Character rig" disabled={busy} value={source.id} options={rigs.map(l=>({value:l.id,label:l.name+(l.visible?'':' (hidden)')}))} onchange={v=>{target=v;playing=false;}}/></label>
   {#if !source.character}<p>Use an existing native rig whose character artwork is bound on separate normal layers. Standard humanoid names map automatically; custom rigs can be mapped explicitly.</p><button disabled={busy} onclick={()=>act(()=>configureCharacter(source!.id))}>Configure selected rig as character</button>{:else}
    <details><summary>Joint role mapping</summary><p class="hint">Assign one distinct bone to each anatomical role; the hip must be a root. No automatic body-part detection is performed.</p><div class="fields"><label>Role<SelectField label="Character joint role" disabled={busy} value={role} options={CHARACTER_ROLES.map(r=>({value:r.id,label:r.label}))} onchange={v=>(role=v as CharacterRole)}/></label><label>Bone<SelectField label="Bone for character role" disabled={busy} value={source.character.roles[role]??''} options={[{value:'',label:'Unmapped'},...source.bones.map(b=>({value:b.id,label:b.name}))]} onchange={v=>act(()=>mapCharacterRole(source!.id,role,v))}/></label></div></details>
    <section aria-label="Independent joint controls"><h3>Joint controls and pose keys</h3>
     <p class="hint">Studio pose edits explicitly create a native key at the chosen scene tick, with connected children and scale fixed at 1. Existing Rig-panel tools retain their Auto-key preference.</p>
     <div class="fields"><label>Scene tick (1-based)<NumberField label="Character scene tick" disabled={busy} value={$frame+1} min={1} max={100000} precision={0} onchange={v=>{pause();frame.set(v-1);}}/></label><button disabled={busy} onclick={()=>act(()=>addCharacterPoseKey(source!.id))}>Add pose key</button></div>
     <label>Joint<SelectField label="Character joint" disabled={busy} value={joint?.id??''} options={source.bones.map(b=>({value:b.id,label:b.name}))} onchange={v=>(jointId=v)}/></label>
     <div class="fields"><label>Angle delta (degrees)<NumberField label="Character joint angle" disabled={busy} value={jointAngle} min={-180} max={180} precision={1} onchange={v=>(jointAngle=v)}/></label>{#if joint&&!joint.parent}<label>Root X offset<NumberField label="Character root X" disabled={busy} value={rootX} precision={1} onchange={v=>(rootX=v)}/></label><label>Root Y offset<NumberField label="Character root Y" disabled={busy} value={rootY} precision={1} onchange={v=>(rootY=v)}/></label>{/if}<button disabled={busy||!joint} onclick={()=>act(()=>poseCharacterJoint(source!.id,joint!.id,jointAngle,joint!.parent?undefined:{x:rootX,y:rootY}))}>Apply joint pose</button></div>
     <details><summary>Joint limits</summary><p class="hint">Limits include rest (0°) and span at most 180°. They constrain Studio poses/takes; existing rig tools remain available.</p><div class="fields"><label>Minimum degrees<NumberField label="Joint minimum angle" disabled={busy} value={limitMin} min={-180} max={0} precision={1} onchange={v=>(limitMin=v)}/></label><label>Maximum degrees<NumberField label="Joint maximum angle" disabled={busy} value={limitMax} min={0} max={180} precision={1} onchange={v=>(limitMax=v)}/></label><button disabled={busy||!joint} onclick={()=>act(()=>setCharacterLimit(source!.id,joint!.id,{min:limitMin*Math.PI/180,max:limitMax*Math.PI/180}))}>Save joint limits</button></div></details>
     <h3>Length-preserving IK</h3><div class="fields"><label>Chain<SelectField label="Character IK chain" disabled={busy} value={limb} options={[{value:'ArmL',label:'Left wrist · two-bone arm'},{value:'ArmR',label:'Right wrist · two-bone arm'},{value:'LegL',label:'Left ankle · two-bone leg'},{value:'LegR',label:'Right ankle · two-bone leg'}]} onchange={v=>(limb=v)}/></label><label>Target X<NumberField label="IK target X" disabled={busy} value={ikX} precision={1} onchange={v=>(ikX=v)}/></label><label>Target Y<NumberField label="IK target Y" disabled={busy} value={ikY} precision={1} onchange={v=>(ikY=v)}/></label></div>
     <button disabled={busy} onclick={()=>act(()=>{const distance=poseCharacterIK(source!.id,limb.startsWith('Arm')?'Arm':'Leg',limb.endsWith('L')?'L':'R',{x:ikX,y:ikY});notice=`Applied constrained IK; target distance ${distance.toFixed(2)} scene pixels. Unreachable targets use the closest allowed pose without stretching.`;})}>Apply IK pose</button>
    </section>
    <section aria-label="Character motion settings"><h3>Editable motion studies</h3>
     <label>Motion<SelectField label="Character motion" disabled={busy} value={kind} options={MOTION_STUDIES.map(m=>({value:m.id,label:m.label}))} onchange={v=>{kind=v as typeof kind;if(kind==='jump'||kind==='jab'||kind==='kick')cycles=1;}}/></label>
     {#if kind==='bridge'}<div class="fields"><label>First existing key tick (0-based)<NumberField label="Bridge first pose tick" disabled={busy} value={from} min={0} precision={0} onchange={v=>(from=v)}/></label><label>Last existing key tick (0-based)<NumberField label="Bridge last pose tick" disabled={busy} value={to} min={1} precision={0} onchange={v=>(to=v)}/></label><label>Easing<SelectField label="Pose bridge easing" disabled={busy} value={ease} options={[{value:'linear',label:'Linear'},{value:'inout',label:'Smooth in / out'}]} onchange={v=>(ease=v as typeof ease)}/></label></div>
     {:else}<div class="fields"><label>Duration (seconds)<NumberField label="Character duration" disabled={busy} value={duration} min={.5} max={8} step={.5} precision={1} onchange={v=>(duration=v)}/></label><label>Cycles<NumberField label="Character cycles" disabled={busy} value={cycles} min={1} max={8} precision={0} onchange={v=>(cycles=v)}/></label><label>Movement amount<SelectField label="Character movement amount" disabled={busy} value={String(strength)} options={[{value:'0.3',label:'Small · 30%'},{value:'0.6',label:'Medium · 60%'},{value:'1',label:'Full · 100%'}]} onchange={v=>(strength=Number(v))}/></label></div>
      {#if kind==='walk'||kind==='run'}<label class="check"><input type="checkbox" bind:checked={travel} disabled={busy}/>Travel across the scene · not a seamless position loop</label>{/if}
     {/if}
     <label>Pose sampling<SelectField label="Character pose sampling" disabled={busy} value={String(step)} options={[{value:'2',label:'Phone · pose key every 2 ticks, native in-betweens'},{value:'1',label:'Every scene tick · more keys, tighter contact'},{value:'4',label:'Draft · every 4 ticks, inspect contact drift'}]} onchange={v=>(step=Number(v) as typeof step)}/></label>
     <p class="hint">Procedural studies use the tick-0 reference pose; bridges use chosen existing keys. At most 480 audited scene ticks, 64 bones and 500 artwork items / 20000 anchors per study. Original rigid cutout shapes/colors remain editable; smooth skins and flat-image segmentation are outside automatic takes. A preview is transient until reviewed and applied.</p>
     {#if kind==='jab'||kind==='kick'}<p class="note">Experimental single-character guard/drill only. Joint limits, fixed lengths and protected head clearance reject unsafe poses. They cannot certify anatomy or infer opponent contact, depth or collision-free fight choreography.</p>{/if}
     {#if problem}<p class="note" role="status">{problem}</p>{/if}
    </section>
   {/if}
  {:else}<p>Add the original character study, or bind your own separate cutouts using the existing Rig panel, then return here.</p>{/if}
  {#if renderError}<p class="hint" role="status">{renderError}</p>{/if}
  {#if renderer}<div class="canvas"><canvas bind:this={canvas} aria-label="Editable character pose preview"></canvas></div>{/if}
  {#if busy}<p role="status">{progress}</p>{/if}{#if error}<p class="error" role="alert">{error}</p>{/if}{#if notice}<p role="status">{notice}</p>{/if}
  {#if preview}<section aria-label="Generated character take"><h3>Character preview ready · {preview.take.report.samples} editable pose keys</h3><p>{frameCount} scene ticks · {(frameCount/preview.request.doc.fps).toFixed(3)} seconds · {preview.request.options.kind}</p>
   {#if stale}<p class="note" role="status">Project or settings changed. Generate again before applying.</p>{/if}
   <div class="actions"><button disabled={tick===0} onclick={()=>{playing=false;tick=Math.max(0,tick-1);}}>Previous character frame</button><button onclick={()=>(playing=!playing)}>{playing?'Pause character preview':'Play character preview'}</button><button disabled={tick>=frameCount-1} onclick={()=>{playing=false;tick=Math.min(frameCount-1,tick+1);}}>Next character frame</button><PlaybackSpeed/></div>
   <input aria-label="Character preview frame" type="range" min={0} max={frameCount-1} step={1} bind:value={tick} oninput={()=>playing=false}/><label class="check"><input type="checkbox" bind:checked={loop}/>Loop character preview</label>
   <p class="hint">Audited {preview.take.report.auditedTicks} ticks. Largest contact-target drift {preview.take.report.maximumContactError.toFixed(2)} scene pixels; largest adjacent endpoint step {preview.take.report.maximumStep.toFixed(2)} pixels. These checks do not establish perceptual quality.</p><ul>{#each preview.take.report.warnings as warning}<li>{warning}</li>{/each}</ul>
   <label class="check"><input type="checkbox" bind:checked={reviewed}/>I reviewed every pose, limb overlap, face, clothing and motion transition.</label><button class="primary" disabled={busy||stale||!reviewed} onclick={apply}>Apply editable character take</button><p class="hint">Adds new native rig/artwork layers and hides the source bundle. No source artwork is replaced; one Undo removes the take and restores visibility. Existing project/video exporters work on the result.</p>
  </section>{/if}
 </div>
 {#snippet footer()}{#if busy}<button class="primary" onclick={cancel}>Cancel character task</button>{:else}<button class="primary" disabled={!source?.character||!!problem} onclick={generate}>Generate character preview</button>{/if}<button onclick={close}>View studio</button>{/snippet}
</Dialog>
<style>
 .studio{display:flex;flex-direction:column;gap:14px;font-size:14px;line-height:1.5;}section{border-top:1px solid var(--border);padding-top:12px;display:flex;flex-direction:column;gap:10px;}h3{font-size:16px;margin:0;}p{margin:0;}label{display:flex;flex-direction:column;gap:5px;min-width:150px;flex:1;}.fields{display:flex;flex-wrap:wrap;gap:10px;align-items:end;}.actions{display:flex;flex-wrap:wrap;gap:7px;}button{min-height:44px;min-width:44px;padding:8px 12px;border:1px solid var(--border);background:var(--bg-elevated);font-size:14px;}button.primary{background:var(--accent);color:#111;}button:disabled{opacity:.45;}input:not([type='checkbox']){min-height:44px;min-width:0;max-width:100%;font-size:16px;border:1px solid var(--border);padding:6px 8px;background:var(--bg-elevated);}.studio :global(select),.studio :global(.number),.studio :global(.number-input){min-height:44px;font-size:16px;}.studio :global(select){background-position:calc(100% - 10px) 20px,calc(100% - 6px) 20px;}summary{min-height:44px;display:flex;align-items:center;cursor:pointer;font-size:14px;}.hint{font-size:13px;color:var(--text-secondary);}.note{padding:10px;border:1px solid var(--warning);color:var(--warning);}.error{padding:10px;border:1px solid var(--error);color:var(--error);}.check{flex-direction:row;align-items:center;gap:10px;min-height:44px;}.check input{width:24px;height:24px;flex-shrink:0;}.canvas{display:flex;align-items:center;justify-content:center;background:#202438;border:1px solid var(--border);min-height:140px;}canvas{max-width:100%;max-height:300px;object-fit:contain;}ul{padding-left:20px;margin:0;font-size:13px;color:var(--text-secondary);} @media(max-width:480px){.fields label{min-width:120px;}canvas{max-height:230px;}}
</style>
