import {get} from 'svelte/store';
import type {ImageItem,Layer} from '$lib/core/types';
import {docVersion,editor,makeLayer} from './editor';
import {activeLayer,frame,selection} from '$lib/stores/app';
import {isLayerLocked,isLayerShown} from '$lib/anim/timeline';
import {validateCharacterAssets} from '$lib/io/character-profiles';
import {documentSessionToken} from '$lib/io/files';
import {checkpointCommitted} from '$lib/io/autosave';
import {cloneCharacterLayers,characterLayers,characterPose} from '$lib/rig/character';
import {generateProTake,validateProOptions,type ProOptions,type ProTake} from '$lib/pro/motion';
import {proCharacter,softenCharacter,guidedImageRig,type Landmarks} from '$lib/pro/character';
export interface ProRequest{doc:typeof editor.doc;revision:number;session:number;options:ProOptions;rigId?:string}
export interface ProPreview{request:ProRequest;take:ProTake}
function main(){if(editor.editStack.length)throw new Error('Return to the main timeline before using Pro Mode.');}
function append(layers:Layer[],name:string,sourceIds:string[]=[],hideItem?:{layerId:string;itemId:string}){
 main();const folder=makeLayer(name,'#80cfc4','folder');for(const l of layers)if(!l.parent)l.parent=folder.id;
 editor.commit(name,d=>{if(hideItem){const item=d.layers.find(l=>l.id===hideItem.layerId)?.keyframes[0].items.find(i=>i.id===hideItem.itemId);if(item)item.visible=false;}for(const id of sourceIds){const l=d.layers.find(l=>l.id===id);if(l)l.visible=false;}d.layers.push(folder,...layers);});const rig=layers.find(l=>l.type==='rig');activeLayer.set(rig?.id??folder.id);frame.set(0);selection.set(new Set());void checkpointCommitted();return rig?.id??folder.id;
}
export function addProCharacter(){main();const d=proCharacter(editor.doc.width,editor.doc.height);return append(d.layers,'Add Pro flexible character');}
export function autoWeightCharacter(rigId:string){main();const source=characterLayers(editor.doc,rigId);if(source.some(l=>isLayerLocked(editor.doc.layers,l)||!isLayerShown(editor.doc.layers,l)))throw new Error('Choose a visible, unlocked character bundle.');const copy=softenCharacter(editor.doc,rigId);append(copy.layers,'Add auto-weighted Pro character',source.map(l=>l.id));return copy.rigId;}
export function addGuidedImageRig(layerId:string,itemId:string,marks:Landmarks){
 main();const layer=editor.doc.layers.find(l=>l.id===layerId);if(!layer||layer.keyframes.length!==1||isLayerLocked(editor.doc.layers,layer)||!isLayerShown(editor.doc.layers,layer))throw new Error('Choose a visible, unlocked static image layer.');const image=layer.keyframes[0].items.find(i=>i.id===itemId);if(image?.type!=='image'||!image.visible||image.locked)throw new Error('Choose a top-level image; preserve complex background layers separately.');
 const d=guidedImageRig(image,marks);append(d.layers,'Add guided Pro image rig',[],{layerId,itemId});return d.rigId;
}
export function capturePro(options:ProOptions,rigId?:string):ProRequest{
 main();validateProOptions(editor.doc,options);if(options.kind!=='action'){
  if(!rigId)throw new Error('Choose a native character.');const layers=characterLayers(editor.doc,rigId);validateCharacterAssets({...editor.doc,layers,symbols:{}});if(layers.some(l=>isLayerLocked(editor.doc.layers,l)||!isLayerShown(editor.doc.layers,l)))throw new Error('Choose a visible, unlocked character bundle.');
  if(layers.some(l=>l.type==='normal'&&(l.keyframes.length!==1||l.keyframes[0].tween)))throw new Error('Pro motion takes need static artwork. Existing animated artwork remains available in the editor.');
 }
 return{doc:editor.doc,revision:get(docVersion),session:documentSessionToken(),options:{...options},rigId};
}
export function currentPro(r:ProRequest){return editor.doc===r.doc&&get(docVersion)===r.revision&&documentSessionToken()===r.session;}
export async function generateProPreview(request:ProRequest,signal:AbortSignal,progress?:(done:number,total:number,label:string)=>void):Promise<ProPreview>{return{request,take:await generateProTake(request.doc,request.options,signal,progress,request.rigId)};}
export function applyProPreview(preview:ProPreview){
 if(!currentPro(preview.request))throw new Error('The project changed. Generate a fresh Pro preview to preserve newer edits.');
 if(!preview.take.layers.length||preview.take.rigIds.some(id=>!preview.take.layers.some(l=>l.id===id&&l.type==='rig')))throw new Error('The Pro take is incomplete.');
 const layers=JSON.parse(JSON.stringify(preview.take.layers)) as Layer[];for(const id of preview.take.rigIds)characterLayers({...editor.doc,layers},id);
 const source=preview.request.options.kind==='action'?[]:characterLayers(editor.doc,preview.request.rigId!).map(l=>l.id);
 return append(layers,'Apply Pro editable motion take',source);
}
export function proImages():{layer:Layer;image:ImageItem}[]{return editor.doc.layers.filter(l=>l.type==='normal'&&l.keyframes.length===1&&isLayerShown(editor.doc.layers,l)&&!isLayerLocked(editor.doc.layers,l)).flatMap(layer=>layer.keyframes[0].items.filter((i):i is ImageItem=>i.type==='image'&&i.visible&&!i.locked&&!i.skin&&!i.mesh).map(image=>({layer,image})));}

export function smoothProKeys(rigId:string){
 main();const layers=characterLayers(editor.doc,rigId);if(layers.some(l=>isLayerLocked(editor.doc.layers,l)||!isLayerShown(editor.doc.layers,l)))throw new Error('Choose a visible, unlocked character bundle.');
 const copy=cloneCharacterLayers(layers,rigId),rig=copy.layers.find(l=>l.id===copy.rigId)!;if(rig.keyframes.length<2)throw new Error('Add at least two native pose keys first.');
 for(const [i,key]of rig.keyframes.entries()){characterPose(rig.bones,rig.character!,key.pose,editor.doc);if(i<rig.keyframes.length-1)key.tween={ease:'linear',interpolation:'monotone'};}
 append(copy.layers,'Add Pro cubic key interpolation',layers.map(l=>l.id));return copy.rigId;
}
