import {describe,it,expect} from 'vitest';
import type {Layer} from '$lib/core/types';
import {makeDoc} from '$lib/editor/editor';
import {makeAsset} from '$lib/core/assets';
import {makeImageItem} from '$lib/core/items';
import {eachItem} from '$lib/core/library';
import {packDoc,parseBytes} from '$lib/io/project';
import {characterDemo} from './character-demo';
import {artworkForRig,assertJointLimit,characterLayers,characterPose,cloneCharacterLayers,profileRig,profileSymbol,validateSkeleton} from './character';
import {worldMatrices} from './bones';
export function fixture(){const doc=makeDoc(640,360,24),demo=characterDemo(640,360);doc.layers=demo.layers;return{doc,rig:doc.layers.find(l=>l.id===demo.rigId)!};}
describe('reusable native character profiles',()=>{
 it('maps independent head/body/arm/leg roles without replacing native bones or artwork',()=>{
  const {doc,rig}=fixture();expect(rig.bones).toHaveLength(17);expect(Object.keys(rig.character!.roles)).toHaveLength(17);expect(characterLayers(doc,rig.id,true)).toHaveLength(2);expect(artworkForRig(doc.layers,rig)).toEqual(rig.character!.artworkLayers);
 });
 it('copies editable profiles with unique bones/items/layers and all skins/roles/poses remapped together',()=>{
  const{doc,rig}=fixture(),symbol=profileSymbol(doc,rig.id,'Aki saved');doc.symbols[symbol.id]=symbol;const source=profileRig(symbol),copy=cloneCharacterLayers(symbol.layers,source.id,{x:12,y:-7}),target=copy.layers.find(l=>l.id===copy.rigId)!;
  expect(target.bones.every(b=>!rig.bones.some(old=>old.id===b.id))).toBe(true);expect(target.character!.artworkLayers).toEqual([copy.layers[0].id]);
  const ids=new Set(target.bones.map(b=>b.id));eachItem(copy.layers,item=>{if(item.skin?.rigid)expect(ids.has(item.skin.rigid)).toBe(true);});
  const before=worldMatrices(source.bones,{}),after=worldMatrices(target.bones,{});for(let i=0;i<source.bones.length;i++){expect(after.get(target.bones[i].id)![4]-before.get(source.bones[i].id)![4]).toBeCloseTo(12);expect(after.get(target.bones[i].id)![5]-before.get(source.bones[i].id)![5]).toBeCloseTo(-7);}
  expect(profileRig(parseBytes(packDoc(doc)).doc.symbols[symbol.id])).toEqual(source);
 });
 it('retains original embedded PNG bytes and full profile data when it is only used in the saved library',()=>{
  const{doc,rig}=fixture(),asset=makeAsset('image','Original.png','data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==');doc.assets[asset.id]=asset;const item=makeImageItem(asset.id,'Original',64,64);item.skin={rigid:rig.character!.roles.head!,weights:[]};doc.layers[1].keyframes[0].items.push(item);const symbol=profileSymbol(doc,rig.id,'PNG profile');doc.symbols[symbol.id]=symbol;doc.layers=makeDoc(640,360,24).layers;
  const restored=parseBytes(packDoc(doc)).doc;expect(restored.assets[asset.id]).toEqual(asset);expect(restored.symbols[symbol.id]).toEqual(symbol);
 });
 it('rejects cyclic/missing/duplicate bones and singular geometry before creating a profile',()=>{
  for(const mutation of [(r:Layer)=>r.bones[0].parent=r.bones[1].id,(r:Layer)=>r.bones[0].parent='missing',(r:Layer)=>r.bones[1].id=r.bones[0].id,(r:Layer)=>r.bones[0].bind=[0,0,0,0,0,0]]){const{rig}=fixture();mutation(rig);expect(()=>validateSkeleton(rig.bones)).toThrow();}
 });
 it('rejects mixed artwork, missing assets, smooth automatic skins and unrelated role mappings',()=>{
  const{doc,rig}=fixture();const original=structuredClone(doc);doc.layers[1].keyframes[0].items[0].skin=null;expect(()=>characterLayers(doc,rig.id)).toThrow(/Separate/);
  const a=structuredClone(original),item=a.layers[1].keyframes[0].items[0];item.skin={rigid:null,weights:[[{bone:rig.bones[0].id,w:1}]]};expect(()=>characterLayers(a,rig.id,true)).toThrow(/rigidly/);
  const b=structuredClone(original);b.layers[2].character!.roles.head='missing';expect(()=>characterLayers(b,rig.id)).toThrow(/distinct/);
 });
 it('enforces safe angular intervals, scale and connected-child invariants',()=>{
  const{rig}=fixture(),id=rig.bones[1].id;
  for(const limit of [{min:1,max:2},{min:-4,max:4},{min:NaN,max:0}])expect(()=>assertJointLimit(limit)).toThrow();
  for(const value of [{rotation:0,x:0,y:0,scale:2},{rotation:0,x:2,y:0,scale:1},{rotation:10,x:0,y:0,scale:1}])expect(()=>characterPose(rig.bones,rig.character!,{[id]:value})).toThrow();
 });
});
