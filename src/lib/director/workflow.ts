// Safe adapter to existing native document history/save/recovery, not a new store.
import {get} from 'svelte/store';
import type {Doc} from '$lib/core/types';
import {docVersion,editor} from '$lib/editor/editor';
import {documentSessionToken,saving} from '$lib/io/files';
import {checkpointCommitted} from '$lib/io/autosave';
import {serialize,projectFileName,PROJECT_EXT,PROJECT_MIME} from '$lib/io/project';
import {saveBlob,deliveryMessage} from '$lib/io/save';
import {sanitizeDirectorTrack,type DirectorTrack} from './camera';
export interface DirectorRequest {doc:Doc;revision:number;session:number}
export function captureDirector():DirectorRequest{
 return{doc:editor.doc,revision:get(docVersion),session:documentSessionToken()};
}
export function currentDirector(request:DirectorRequest){return !editor.editStack.length&&request.doc===editor.doc&&request.revision===get(docVersion)&&request.session===documentSessionToken();}
export function applyDirector(request:DirectorRequest,track:DirectorTrack):DirectorRequest{
 if(!currentDirector(request))throw new Error('The project changed. Reload it before applying this Director draft.');
 const value=sanitizeDirectorTrack(track,request.doc);if(!value)throw new Error('Add a valid shot before applying.');
 if(JSON.stringify(value)!==JSON.stringify(editor.doc.director))editor.commit('Apply Director storyboard',d=>{d.director=value;});
 void checkpointCommitted();return captureDirector();
}
export async function saveDirectorCopy(doc:Doc,track:DirectorTrack,request?:DirectorRequest):Promise<string>{
 if(get(saving))throw new Error('A save is already in progress. Wait before downloading a Director copy.');
 if(request&&!currentDirector(request))throw new Error('The project changed. Reload before downloading this draft.');
 const value=sanitizeDirectorTrack(track,doc);if(!value)throw new Error('Add a valid shot before saving.');
 const name=projectFileName(doc.name+' · Director'),blob=serialize({...doc,director:value});
 saving.set(true);
 try{
  // Start the picker while the click is active; checkpoint only committed work.
  const pending=saveBlob(blob,name,{ext:PROJECT_EXT,mime:PROJECT_MIME,description:'Editable brainIMATE Director project'});
  void checkpointCommitted();const receipt=await pending;
  if(!receipt)return 'Director copy save cancelled. Your open project is unchanged.';
  const newer=request&&!currentDirector(request)?' Newer edits remain in the open project; save them separately.':'';
  return deliveryMessage(receipt.fileName,receipt.delivery)+newer;
 }finally{saving.set(false);}
}
