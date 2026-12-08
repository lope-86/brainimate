import {get} from 'svelte/store';
import {editor,docVersion,makeLayer} from './editor';
import {activeLayer,selection,frame} from '$lib/stores/app';
import {documentSessionToken} from '$lib/io/files';
import {checkpointCommitted} from '$lib/io/autosave';
import {validateCharacterAssets} from '$lib/io/character-profiles';
import type {PreparedNative} from '$lib/preparation/native';
export function capturePreparation(){if(editor.editStack.length)throw Error('Return to the main timeline before preparing characters.');return{doc:editor.doc,revision:get(docVersion),session:documentSessionToken()};}
export type PreparationRequest=ReturnType<typeof capturePreparation>;
export function currentPreparation(r:PreparationRequest){return r.doc===editor.doc&&r.revision===get(docVersion)&&r.session===documentSessionToken();}
export function applyPreparedCharacter(r:PreparationRequest,result:PreparedNative){
 if(!currentPreparation(r))throw Error('Newer project edits were detected. Build a new preview to preserve them.');if(editor.editStack.length)throw Error('Return to the main timeline.');const assets={...editor.doc.assets,...result.assets};validateCharacterAssets({...editor.doc,layers:result.layers,symbols:{},episode:undefined,automation:undefined,assets});
 const folder=makeLayer('Prepared character · '+result.layers.find(l=>l.id===result.rigId)!.name,'#80cfc4','folder');for(const layer of result.layers)if(!layer.parent)layer.parent=folder.id;
 editor.commit('Add reviewed character preparation',d=>{d.layers.push(folder,...result.layers);for(const[id,a]of Object.entries(result.assets))d.assets[id]=a;});activeLayer.set(result.rigId);selection.set(new Set());frame.set(0);void checkpointCommitted();return result.rigId;
}
