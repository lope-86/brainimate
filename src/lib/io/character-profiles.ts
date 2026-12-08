import {unzipSync} from 'fflate';
import {get} from 'svelte/store';
import {fileSave} from 'browser-fs-access';
import type {Doc,Layer,Symbol} from '$lib/core/types';
import {makeAsset,pruneAssets} from '$lib/core/assets';
import {eachItem} from '$lib/core/library';
import {newId} from '$lib/core/ids';
import {characterLayers,cloneCharacterLayers,profileRig,CHARACTER_LIMITS} from '$lib/rig/character';
import {editor,makeDoc} from '$lib/editor/editor';
import {documentSessionToken,saving} from './files';
import {abortable} from './interpolation';
import {checkAbort} from './render';
import {checkpointCommitted} from './autosave';
import {pickProjectFile} from './picker';
import {parseBytes,projectFileName,packDoc} from './project';
import {deliveryMessage} from './save';
import {addToast} from '$lib/stores/app';
import {imageHeader} from './image-sequence';
const MiB=1024*1024;
export function validateCharacterAssets(doc:Doc){
 let bytes=0,pixels=0;
 for(const a of Object.values(pruneAssets({...doc,episode:undefined,automation:undefined}).assets)){
  if(typeof a.data!=='string'||!a.data.startsWith('data:')||!a.data.includes(';base64,'))throw new Error('Character assets must be embedded local images/fonts.');
  const body=a.data.slice(a.data.indexOf(',')+1);bytes+=body.length*.75;if(bytes>32*MiB)throw new Error('Character preview exceeds its 32 MiB embedded-asset budget. Use a smaller source copy.');
  if(a.type==='image'){
   if(!/^data:image\/(png|jpeg);base64,/i.test(a.data))throw new Error('Character image cutouts currently support PNG/JPEG. Existing editor imports retain their supported formats.');
   const prefix=atob(body.slice(0,a.data.startsWith('data:image/png')?44:349528)),h=imageHeader(Uint8Array.from(prefix,c=>c.charCodeAt(0)));pixels+=h.width*h.height;
   if(h.width*h.height>24000000||pixels>32000000)throw new Error('Character image decode exceeds 24 MP per source / 32 MP total.');
  }else if(a.type==='font'){if(body.length*.75>4*MiB)throw new Error('A character font exceeds 4 MiB.');}
  else throw new Error('Unsupported character asset type.');
 }
}
export function characterRenderDoc(doc:Doc,layers:Layer[]):Doc{
 // Profiles contain editable paths/text/images/groups, not symbol instances.
 // Exclude unrelated scene/library assets before any native decode.
 return pruneAssets({...doc,episode:undefined,automation:undefined,layers,symbols:{}});
}
export function characterProfileProject(doc:Doc,profileId:string):Doc{
 const profile=doc.symbols[profileId];if(!profile)throw new Error('Choose a saved character profile.');const rig=profileRig(profile);characterLayers({...doc,layers:profile.layers},rig.id);
 const canvas=profile.character?.canvas??doc,result={...makeDoc(canvas.width,canvas.height,doc.fps),name:profile.name,layers:profile.layers,symbols:{[profile.id]:profile},assets:doc.assets};return pruneAssets(result);
}
function assertProfileArchiveBudget(bytes:Uint8Array){
 if(bytes.length>16*MiB)throw new Error('Profile files are limited to 16 MiB compressed.');
 if(bytes[0]===80&&bytes[1]===75){let total=0,count=0;unzipSync(bytes,{filter:info=>{count++;total+=info.originalSize;if(count>128||total>32*MiB||info.name==='document.json'&&info.originalSize>2*MiB)throw new Error('The profile exceeds its 128-file / 32 MiB unpacked / 2 MiB document budget.');return false;}});}
}
export function readCharacterProfile(bytes:Uint8Array):{doc:Doc;profile:Symbol}{
 assertProfileArchiveBudget(bytes);
 const doc=parseBytes(bytes).doc,profiles=Object.values(doc.symbols).filter(s=>s.character);
 if(profiles.length!==1)throw new Error('Choose a profile project containing exactly one saved character profile. Open full projects with the existing Open command.');
 const profile=profiles[0],rig=profileRig(profile),canvas=profile.character?.canvas;
 if(canvas&&(!Number.isFinite(canvas.width)||!Number.isFinite(canvas.height)||canvas.width<=0||canvas.height<=0))throw new Error('The profile canvas dimensions are invalid.');
 characterLayers({...doc,layers:profile.layers},rig.id);validateCharacterAssets({...doc,layers:profile.layers,symbols:{}});return{doc,profile};
}
export function mergeCharacterProfile(current:Doc,source:Doc,profile:Symbol):{profile:Symbol;assets:Doc['assets']}{
 const rig=profileRig(profile);characterLayers({...source,layers:profile.layers},rig.id);validateCharacterAssets({...source,layers:profile.layers,symbols:{}});
 const copy=cloneCharacterLayers(profile.layers,rig.id),id=newId(),next:Symbol={...profile,id,character:{...profile.character!,rigLayer:copy.rigId},layers:copy.layers};copy.layers.find(l=>l.id===copy.rigId)!.character!.profileId=id;
 const sourceAssets=characterRenderDoc(source,profile.layers).assets,assets:Doc['assets']={},mapping=new Map<string,string>();
 for(const [old,a]of Object.entries(sourceAssets)){
  if(a.type==='font'&&Object.values(current.assets).some(b=>b.type==='font'&&b.name===a.name&&b.data!==a.data))throw new Error(`Font ${a.name} conflicts with an existing project font. No profile was imported.`);
  const canonical=makeAsset(a.type,a.name,a.data);if(current.assets[canonical.id]&&current.assets[canonical.id].data!==a.data)canonical.id=newId();mapping.set(old,canonical.id);if(!current.assets[canonical.id])assets[canonical.id]=canonical;
 }
 eachItem(next.layers,item=>{if(item.type==='image')item.asset=mapping.get(item.asset)??item.asset;});
 for(const layer of next.layers)if(layer.character){const def=layer.character;if(def.sourceAssets)def.sourceAssets=def.sourceAssets.map(id=>mapping.get(id)??id);if(def.preparation){const p=def.preparation;p.source=mapping.get(p.source)??p.source;p.mask=mapping.get(p.mask)??p.mask;for(const part of p.parts){part.asset=mapping.get(part.asset)??part.asset;if(part.original)part.original=mapping.get(part.original)??part.original;}}}
 return{profile:next,assets};
}
export async function chooseCharacterProfile(signal=new AbortController().signal):Promise<string>{
 const session=documentSessionToken(),before=editor.doc,file=await abortable(pickProjectFile(),signal);checkAbort(signal);if(file.size>16*MiB)throw new Error('Profile files are limited to 16 MiB.');const loaded=readCharacterProfile(new Uint8Array(await abortable(file.arrayBuffer(),signal)));checkAbort(signal);
 if(session!==documentSessionToken()||before!==editor.doc)throw new Error('The project changed while choosing a profile. Choose the file again to preserve newer edits.');
 if(Object.values(editor.doc.symbols).filter(s=>s.character).length>=CHARACTER_LIMITS.profiles)throw new Error('The project already has 24 character profiles.');
 const merged=mergeCharacterProfile(editor.doc,loaded.doc,loaded.profile);editor.commit('Import reusable character profile',d=>{d.symbols[merged.profile.id]=merged.profile;for(const[id,a]of Object.entries(merged.assets))d.assets[id]=a;});void checkpointCommitted();return merged.profile.id;
}
export async function downloadCharacterProfile(id:string):Promise<void>{
 if(get(saving))throw new Error('A save is already in progress. Wait before downloading a character profile.');
 const doc=characterProfileProject(editor.doc,id);validateCharacterAssets(doc);const name=projectFileName(doc.name+' character');const bytes=packDoc(doc);assertProfileArchiveBudget(bytes);const blob=new Blob([bytes as Uint8Array<ArrayBuffer>],{type:'application/zip'});void checkpointCommitted();
 saving.set(true);try{const picked=await fileSave(blob,{fileName:name,extensions:['.brainimate'],mimeTypes:['application/zip'],description:'Reusable brainIMATE character profile',id:'brainimate-character-profile'});addToast(deliveryMessage(picked?.name??name,picked?'saved':'download'),picked?'success':'info',12000);}finally{saving.set(false);}
}
