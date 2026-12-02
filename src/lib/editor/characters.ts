// Commands adapt profiles and takes to existing editor history/layers. They never
// replace a project or write over its source rig/artwork.
import {get} from 'svelte/store';
import type {CharacterRole,JointLimit,Layer,Symbol,Vec} from '$lib/core/types';
import {cloneCharacterLayers,artworkForRig,assertJointLimit,characterLayers,characterPose,inferredDefinition,profileRig,profileSymbol,roleBone,limbChain,validateSkeleton,CHARACTER_LIMITS} from '$lib/rig/character';
import {characterDemo} from '$lib/rig/character-demo';
import {generateCharacterTake,planCharacterMotion,type CharacterMotionOptions,type CharacterTake} from '$lib/rig/character-motion';
import {poseOf,tipOf,worldMatrices,type Pose} from '$lib/rig/bones';
import {solveChain} from '$lib/rig/ik';
import {poseAt} from '$lib/render/frame';
import {isLayerLocked,isLayerShown,poseKeyframe} from '$lib/anim/timeline';
import {activeLayer,frame,selection} from '$lib/stores/app';
import {documentSessionToken} from '$lib/io/files';
import {checkpointCommitted} from '$lib/io/autosave';
import {docVersion,editor,makeLayer} from './editor';

export interface CharacterRequest {doc:typeof editor.doc;revision:number;session:number;rigId:string;options:CharacterMotionOptions}
export interface CharacterPreview {request:CharacterRequest;take:CharacterTake}
function main(){if(editor.editStack.length)throw new Error('Return to the main timeline before using Character studio. Existing symbol editing remains available.');}
function editable(rigId:string):Layer{
 main();const layer=editor.doc.layers.find(l=>l.id===rigId);if(!layer||layer.type!=='rig'||!isLayerShown(editor.doc.layers,layer)||isLayerLocked(editor.doc.layers,layer))throw new Error('Choose a visible, unlocked rig.');return layer;
}
function focus(id:string){activeLayer.set(id);selection.set(new Set());frame.set(0);}
export function addCharacterDemo():string{
 main();const demo=characterDemo(editor.doc.width,editor.doc.height);editor.commit('Add original character study',d=>{d.layers.push(...demo.layers);});focus(demo.rigId);void checkpointCommitted();return demo.rigId;
}
export function configureCharacter(rigId:string):void{
 const rig=editable(rigId),def=inferredDefinition(rig,artworkForRig(editor.doc.layers,rig));validateSkeleton(rig.bones);if(!def.artworkLayers.length)throw new Error('Bind artwork on its own normal layer to this rig first, using the existing Rig panel.');
 editor.commit('Configure character roles',d=>{d.layers.find(l=>l.id===rigId)!.character=def;});
}
export function mapCharacterRole(rigId:string,role:CharacterRole,boneId:string){
 const rig=editable(rigId);if(!rig.character||boneId&&!rig.bones.some(b=>b.id===boneId))throw new Error('Choose a bone in this character.');const def=structuredClone(rig.character);for(const[r,id]of Object.entries(def.roles))if(id===boneId&&r!==role)delete def.roles[r as CharacterRole];if(boneId)def.roles[role]=boneId;else delete def.roles[role];
 editor.commit('Map character joint role',d=>{d.layers.find(l=>l.id===rigId)!.character=def;});
}
export function setCharacterLimit(rigId:string,boneId:string,limit:JointLimit){
 const rig=editable(rigId);if(!rig.character||!rig.bones.some(b=>b.id===boneId))throw new Error('Choose a character bone.');assertJointLimit(limit);
 editor.commit('Set character joint limits',d=>{d.layers.find(l=>l.id===rigId)!.character!.limits[boneId]={...limit};});
}
function writeCharacterPose(rigId:string,pose:Pose,label:string){
 const tick=editor.frame,rig=editable(rigId),layers=characterLayers(editor.doc,rigId);
 if(!Number.isInteger(tick)||tick<0||tick>=100000)throw new Error('Choose a valid scene tick.');
 if(!rig.keyframes.some(k=>k.frame===tick)&&rig.keyframes.length>=CHARACTER_LIMITS.keys)throw new Error('This character already has 600 pose keys.');
 editor.commit(label,d=>{const target=d.layers.find(l=>l.id===rigId)!;poseKeyframe(target,tick,true,'inout').pose=pose;for(const source of layers){const l=d.layers.find(l=>l.id===source.id)!;l.length=Math.max(l.length,tick+1);}});
}
export function addCharacterPoseKey(rigId:string){const rig=editable(rigId);writeCharacterPose(rigId,{...poseAt(rig,editor.frame)},'Add character pose key');}
export function poseCharacterJoint(rigId:string,boneId:string,degrees:number,rootOffset?:Vec){
 const rig=editable(rigId);characterLayers(editor.doc,rigId);const bone=rig.bones.find(b=>b.id===boneId);if(!bone||!Number.isFinite(degrees))throw new Error('Choose a finite joint angle.');
 const pose:Pose={...poseAt(rig,editor.frame)},old=poseOf(pose,boneId);if(rootOffset&&bone.parent)throw new Error('Only root joints can translate; child joints stay connected.');pose[boneId]={...old,rotation:degrees*Math.PI/180,...(rootOffset?rootOffset:{}),scale:1};characterPose(rig.bones,rig.character!,pose,editor.doc);writeCharacterPose(rigId,pose,'Pose character joint');
}
export function poseCharacterIK(rigId:string,part:'Arm'|'Leg',side:'L'|'R',target:Vec):number{
 const rig=editable(rigId);characterLayers(editor.doc,rigId);if(![target.x,target.y].every(Number.isFinite)||Math.abs(target.x)>editor.doc.width*2||Math.abs(target.y)>editor.doc.height*2)throw new Error('Use a finite IK target within twice the scene size.');
 const{lower}=limbChain(rig,part,side);let pose=solveChain(rig.bones,poseAt(rig,editor.frame),lower.id,{x:lower.length,y:0},target,{limit:2,memo:{side:1}});
 for(const b of rig.bones){const limit=rig.character!.limits[b.id];if(limit&&pose[b.id])pose[b.id]={...pose[b.id],rotation:Math.max(limit.min,Math.min(limit.max,pose[b.id].rotation))};}
 characterPose(rig.bones,rig.character!,pose,editor.doc);const at=tipOf(worldMatrices(rig.bones,pose).get(lower.id)!,lower);writeCharacterPose(rigId,pose,'Pose character with constrained IK');return Math.hypot(at.x-target.x,at.y-target.y);
}
export function saveCharacterProfile(rigId:string,name:string):string{
 editable(rigId);if(Object.values(editor.doc.symbols).filter(s=>s.character).length>=CHARACTER_LIMITS.profiles)throw new Error('A project can hold at most 24 character profiles. Keep additional profiles in downloaded projects.');
 const profile=profileSymbol(editor.doc,rigId,name);editor.commit('Save reusable character profile',d=>{d.symbols[profile.id]=profile;});void checkpointCommitted();return profile.id;
}
function appendCharacter(layers:Layer[],rigId:string,name:string):string{
 const folder=makeLayer(name,'#8d91db','folder');for(const l of layers)if(!l.parent)l.parent=folder.id;
 editor.commit('Insert reusable character',d=>{d.layers.push(folder,...layers);});focus(rigId);void checkpointCommitted();return rigId;
}
export function insertCharacterProfile(profileId:string,offset:Vec={x:0,y:0},fit=true):string{
 main();const profile=editor.doc.symbols[profileId];if(!profile)throw new Error('Choose a saved character profile.');const rig=profileRig(profile);characterLayers({...editor.doc,layers:profile.layers},rig.id);
 const canvas=profile.character?.canvas;let factor=fit&&canvas?Math.min(editor.doc.width/canvas.width,editor.doc.height/canvas.height):1;if(!Number.isFinite(factor)||factor<.05||factor>20)throw new Error('The profile scale is outside the supported 5–2000% range. Insert at saved size instead.');
 const copy=cloneCharacterLayers(profile.layers,rig.id,offset,factor);return appendCharacter(copy.layers,copy.rigId,profile.name+' · editable copy');
}
export function captureCharacterMotion(rigId:string,options:CharacterMotionOptions):CharacterRequest{
 const rig=editable(rigId),layers=characterLayers(editor.doc,rigId,true);if(layers.some(l=>isLayerLocked(editor.doc.layers,l)||!isLayerShown(editor.doc.layers,l)))throw new Error('All character artwork must be visible and unlocked for a new take.');planCharacterMotion(editor.doc,rig.id,options);
 return{doc:editor.doc,revision:get(docVersion),session:documentSessionToken(),rigId,options:{...options}};
}
export function currentCharacterMotion(r:CharacterRequest){return editor.doc===r.doc&&get(docVersion)===r.revision&&documentSessionToken()===r.session;}
export async function generateCharacterPreview(request:CharacterRequest,signal:AbortSignal,onprogress?:(done:number,total:number,stage:string)=>void):Promise<CharacterPreview>{
 return{request,take:await generateCharacterTake(planCharacterMotion(request.doc,request.rigId,request.options),signal,onprogress)};
}
export function applyCharacterPreview(preview:CharacterPreview):string{
 const r=preview.request;if(!currentCharacterMotion(r))throw new Error('The project changed. Generate a fresh character preview before applying.');
 editable(r.rigId);const expected=planCharacterMotion(editor.doc,r.rigId,r.options);if(preview.take.report.auditedTicks!==expected.to-expected.from+1||preview.take.plan.rig.id!==r.rigId)throw new Error('The character take is incomplete. Generate it again.');
 const copy=cloneCharacterLayers(preview.take.layers,r.rigId),folder=makeLayer(`${expected.rig.name} · ${r.options.kind} take`,'#8d91db','folder');for(const l of copy.layers)if(!l.parent)l.parent=folder.id;
 editor.commit('Apply character motion take',d=>{for(const source of expected.layers)d.layers.find(l=>l.id===source.id)!.visible=false;d.layers.push(folder,...copy.layers);});focus(copy.rigId);void checkpointCommitted();return copy.rigId;
}
