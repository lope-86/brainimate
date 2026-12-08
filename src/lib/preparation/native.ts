import type {Asset,Doc,Layer} from '$lib/core/types';
import {makeImageItem} from '$lib/core/items';
import {scale,translate,multiply} from '$lib/core/mat';
import {proLayer,landmarkSkeleton,type Landmarks} from '$lib/pro/character';
import {addBone} from '$lib/rig/bones';
import {inferredDefinition,characterLayers,defaultJointLimit} from '$lib/rig/character';
import type {PreparationSource,Cutout} from './source';
import {validatePart} from './parts';
export interface PreparedNative {layers:Layer[];assets:Record<string,Asset>;rigId:string;warnings:string[]}
export function buildPreparedCharacter(doc:Doc,source:Pick<PreparationSource,'asset'|'width'|'height'>,mask:Asset,marks:Landmarks,cutouts:Cutout[]):PreparedNative{
 const k=Math.min(1,doc.width*.75/source.width,doc.height*.85/source.height),transform=multiply(translate((doc.width-source.width*k)/2,(doc.height-source.height*k)/2),scale(k)),input=makeImageItem(source.asset.id,source.asset.name,source.width,source.height,transform),{rig}=landmarkSkeleton(input,marks),layers:Layer[]=[],assets:Record<string,Asset>={[source.asset.id]:source.asset,[mask.id]:mask},by=new Map<string,Layer>(),components=new Map<string,string>();rig.character=inferredDefinition(rig,[]);rig.name=source.asset.name+' · prepared character';
 if(!cutouts.length)throw Error('No visible cutouts were prepared.');
 for(const c of cutouts){validatePart(c.part,source.width,source.height);if(!c.part.reviewed)throw Error('Review every part before rig preparation.');let layer=by.get(c.part.id);if(!layer){layer=proLayer(c.part.name);layers.push(layer);by.set(c.part.id,layer);const parent=rig.character.roles[c.part.bone];if(!parent)throw Error('Assign a valid parent body role to '+c.part.name);const pivot={x:transform[0]*c.part.pivot.x+transform[4],y:transform[3]*c.part.pivot.y+transform[5]},component=addBone(rig.bones,parent,pivot,{x:pivot.x+Math.max(1,source.height*k*.015),y:pivot.y},{},{name:c.part.name+' · pivot',color:'#80cfc4',reach:.4});components.set(c.part.id,component.id);rig.character.limits[component.id]=defaultJointLimit();}
  const item=makeImageItem(c.asset.id,c.part.name,c.width,c.height,multiply(transform,c.placement??translate(c.x,c.y)));item.skin={rigid:components.get(c.part.id)!,weights:[]};layer.keyframes[0].items.push(item);assets[c.asset.id]=c.asset;if(c.original)assets[c.original.id]=c.original;
 }
 if(rig.bones.length>64)throw Error('This prepared rig exceeds the current 64-bone character budget. Combine regions sharing a pivot or split independent components.');
 rig.character.artworkLayers=layers.map(l=>l.id);rig.character.sourceAssets=[...new Set([source.asset.id,mask.id,...cutouts.flatMap(c=>c.original?[c.original.id]:[])])];rig.character.preparation={version:1,source:source.asset.id,mask:mask.id,width:source.width,height:source.height,landmarks:structuredClone(marks),parts:cutouts.map(c=>({name:c.part.name,role:c.part.role,asset:c.asset.id,...(c.original?{original:c.original.id}:{}),polygon:structuredClone(c.part.polygon),pivot:{...c.part.pivot}}))};layers.push(rig);characterLayers({...doc,layers,assets},rig.id);
 return{layers,assets,rigId:rig.id,warnings:['Original-resolution cutouts use independent rigid pivots. No entire-character image stretch is used.','Only source-visible pixels exist around joints. Review overlap, replace missing surfaces and inspect every pose before production.','Frontal part/landmark suggestions are not verified anatomical detection. Hair, facial details, fingers and hidden garments need explicit prepared parts or manual correction.']};
}
