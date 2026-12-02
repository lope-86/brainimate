import {afterEach,beforeEach,describe,it,expect} from 'vitest';
import {get} from 'svelte/store';
import {copySymbol} from '$lib/core/library';
import {poseAt} from '$lib/render/frame';
import {poseOf,worldMatrices} from '$lib/rig/bones';
import {characterLayers,profileRig,roleBone} from '$lib/rig/character';
import {setGroup} from '$lib/stores/preferences';
import {activeLayer,frame} from '$lib/stores/app';
import {createDocument} from '$lib/io/files';
import {editor} from './editor';
import {duplicateLayer} from './layers';
import {addCharacterDemo,addCharacterPoseKey,applyCharacterPreview,captureCharacterMotion,configureCharacter,generateCharacterPreview,insertCharacterProfile,mapCharacterRole,poseCharacterIK,poseCharacterJoint,saveCharacterProfile,setCharacterLimit} from './characters';
import type {CharacterMotionOptions} from '$lib/rig/character-motion';
const options:CharacterMotionOptions={kind:'walk',duration:2,cycles:2,strength:.6,travel:false,step:2,from:0,to:24,ease:'linear'};
beforeEach(()=>{createDocument(640,360,24);setGroup('general',{autosave:false});});afterEach(()=>setGroup('timeline',{autoKey:true}));
describe('incremental character editor commands',()=>{
 it('adds original editable study alongside existing work with atomic Undo/Redo',()=>{
  const before=editor.doc,id=addCharacterDemo();expect(editor.doc.layers[0]).toEqual(before.layers[0]);expect(editor.doc.layers.find(l=>l.id===id)?.bones.length).toBe(17);const after=editor.doc;editor.undo();expect(editor.doc).toEqual(before);editor.redo();expect(editor.doc).toEqual(after);
 });
 it('moves the head independently and explicitly creates current-tick pose keys without changing legacy auto-key',()=>{
  const id=addCharacterDemo(),rig=editor.doc.layers.find(l=>l.id===id)!,head=roleBone(rig,'head'),art=editor.doc.layers.find(l=>l.id===rig.character!.artworkLayers[0])!;setGroup('timeline',{autoKey:false});frame.set(24);poseCharacterJoint(id,head.id,20);
  const output=editor.doc.layers.find(l=>l.id===id)!;expect(output.keyframes.map(k=>k.frame)).toEqual([0,24]);expect(poseOf(poseAt(output,24),head.id).rotation).toBeCloseTo(Math.PI/9);expect(Object.keys(poseAt(output,24))).toEqual([head.id]);expect(editor.doc.layers.find(l=>l.id===art.id)!.keyframes).toEqual(art.keyframes);expect(editor.doc.layers.find(l=>l.id===art.id)!.length).toBe(25);
 });
 it('preserves limb lengths through constrained IK and reports unreachable target distance',()=>{
  const id=addCharacterDemo(),rig=editor.doc.layers.find(l=>l.id===id)!,end=roleBone(rig,'lowerArmR'),m=worldMatrices(rig.bones,{}).get(end.id)!,x=m[4]+m[0]*end.length+10,y=m[5]+m[1]*end.length-8;expect(poseCharacterIK(id,'Arm','R',{x,y})).toBeLessThan(1);
  const after=editor.doc.layers.find(l=>l.id===id)!;expect(after.bones).toEqual(rig.bones);expect(Object.values(poseAt(after,0)).every(p=>p.scale===1)).toBe(true);const before=editor.doc;expect(()=>poseCharacterIK(id,'Arm','R',{x:Infinity,y:1})).toThrow();expect(editor.doc).toBe(before);
 });
 it('saves profiles, creates independent editable copies and supports native symbol duplication',()=>{
  const id=addCharacterDemo(),profile=saveCharacterProfile(id,'Aki reusable'),source=editor.doc.symbols[profile],dup=copySymbol(source,'Aki duplicate');expect(profileRig(dup).character!.profileId).toBe(dup.id);expect(dup.character!.rigLayer).not.toBe(source.character!.rigLayer);
  const first=insertCharacterProfile(profile,{x:-100,y:0}),second=insertCharacterProfile(profile,{x:100,y:0});const ids=editor.doc.layers.flatMap(l=>l.bones.map(b=>b.id));expect(new Set(ids).size).toBe(ids.length);expect(first).not.toBe(second);expect(editor.doc.symbols[profile]).toEqual(source);
 });
 it('uniformly fits a saved character without scaling limb poses or changing original vector geometry',()=>{
  const id=addCharacterDemo(),profile=saveCharacterProfile(id,'Fit profile'),saved=editor.doc.symbols[profile];editor.commit('New scene size',d=>{d.width=320;d.height=180;});const inserted=insertCharacterProfile(profile),rig=editor.doc.layers.find(l=>l.id===inserted)!,old=profileRig(saved);expect(rig.bones[0].length).toBeCloseTo(old.bones[0].length*.5);expect(editor.doc.symbols[profile]).toEqual(saved);
 });
 it('allows explicit role mapping for custom names and rejects invalid joint limits without changing work',()=>{
  const id=addCharacterDemo();editor.commit('Custom rig',d=>{const r=d.layers.find(l=>l.id===id)!;delete r.character;r.bones.forEach((b,i)=>b.name='Joint '+i);});configureCharacter(id);let rig=editor.doc.layers.find(l=>l.id===id)!;expect(Object.keys(rig.character!.roles)).toHaveLength(0);mapCharacterRole(id,'hip',rig.bones[0].id);mapCharacterRole(id,'head',rig.bones[4].id);expect(()=>saveCharacterProfile(id,'Mapped profile')).not.toThrow();const before=editor.doc;expect(()=>setCharacterLimit(id,rig.bones[4].id,{min:1,max:2})).toThrow();expect(editor.doc).toBe(before);
 });
 it('applies a reviewed take as a fresh native bundle, retains originals/assets and undoes atomically',async()=>{
  const id=addCharacterDemo(),before=editor.doc,preview=await generateCharacterPreview(captureCharacterMotion(id,options),new AbortController().signal),next=applyCharacterPreview(preview),applied=editor.doc;expect(next).not.toBe(id);for(const l of characterLayers(before,id))expect({...applied.layers.find(x=>x.id===l.id),visible:true}).toEqual(l);expect(applied.assets).toEqual(before.assets);expect(applied.fps).toBe(24);editor.undo();expect(editor.doc).toEqual(before);editor.redo();expect(editor.doc).toEqual(applied);
 });
 it('never applies stale work after edits/undo or document replacement, and rejects hidden/locked source layers',async()=>{
  const id=addCharacterDemo(),preview=await generateCharacterPreview(captureCharacterMotion(id,options),new AbortController().signal);editor.commit('New edit',d=>{d.name='New';});editor.undo();const before=editor.doc;expect(()=>applyCharacterPreview(preview)).toThrow(/changed/);expect(editor.doc).toBe(before);editor.commit('Lock source',d=>{d.layers.find(l=>l.id===id)!.locked=true;});expect(()=>captureCharacterMotion(id,options)).toThrow(/unlocked/);createDocument(64,64,24);expect(()=>applyCharacterPreview(preview)).toThrow(/changed/);
 });
 it('duplicates a complete character safely through existing rig and folder timeline commands',()=>{
  const id=addCharacterDemo();duplicateLayer(id);let ids=editor.doc.layers.flatMap(l=>l.bones.map(b=>b.id));expect(new Set(ids).size).toBe(ids.length);const folder=editor.doc.layers.find(l=>l.type==='folder')!;duplicateLayer(folder.id);ids=editor.doc.layers.flatMap(l=>l.bones.map(b=>b.id));expect(new Set(ids).size).toBe(ids.length);const current=get(activeLayer)!;expect(()=>characterLayers(editor.doc,current)).not.toThrow();
 });
 it('creates an explicit pose key without changing other characters',()=>{
  const a=addCharacterDemo(),b=addCharacterDemo(),before=characterLayers(editor.doc,a);frame.set(18);addCharacterPoseKey(b);expect(characterLayers(editor.doc,a)).toEqual(before);expect(editor.doc.layers.find(l=>l.id===b)!.keyframes.some(k=>k.frame===18)).toBe(true);
 });
});
