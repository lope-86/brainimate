import {it,expect} from 'vitest';
import {makeDoc,makeLayer} from '$lib/editor/editor';
import {makeImageItem,makeInstance} from '$lib/core/items';
import {proRenderDoc} from './pro-render';
import {DEFAULT_PRO_OPTIONS} from '$lib/pro/motion';
import {proCharacter} from '$lib/pro/character';
import {characterLayers} from '$lib/rig/character';
it('retains complex visible/nested background assets and excludes unrelated profile decode data',()=>{
 const doc=makeDoc(640,360,24),inner=makeLayer('Nested artwork','#fff'),outer=makeLayer('Background symbol','#fff');inner.keyframes[0].items=[makeImageItem('used','Original background',640,360)];outer.keyframes[0].items=[makeInstance('inner','Background')];doc.layers[0].keyframes[0].items=[makeInstance('outer','Complex scene')];doc.symbols={inner:{id:'inner',name:'Inner',kind:'graphic',layers:[inner]},outer:{id:'outer',name:'Outer',kind:'graphic',layers:[outer]},unused:{id:'unused',name:'Unrelated profile',kind:'graphic',layers:[makeLayer('Unused','#fff')]}};doc.assets={used:{id:'used',type:'image',name:'Keep',data:'original'},unused:{id:'unused',type:'image',name:'Skip',data:'huge'}};
 const before=JSON.stringify(doc),preview:any={request:{doc,options:DEFAULT_PRO_OPTIONS},take:{layers:[]}},out=proRenderDoc(preview);expect(Object.keys(out.symbols).sort()).toEqual(['inner','outer']);expect(out.assets).toEqual({used:doc.assets.used});expect(JSON.stringify(doc)).toBe(before);
});
it('hides replaced character artwork while retaining existing background and copied rigs',()=>{
 const doc=makeDoc(640,360,24),source=proCharacter(640,360),take=proCharacter(640,360);doc.layers.push(...source.layers);const result=proRenderDoc({request:{doc,revision:0,session:0,rigId:source.rigId,options:{...DEFAULT_PRO_OPTIONS,kind:'walk'}},take:{layers:take.layers,rigIds:[take.rigId],length:1,fps:24,report:{} as any}});expect(result.layers[0]).toBe(doc.layers[0]);for(const l of characterLayers(doc,source.rigId))expect(result.layers.some(x=>x.id===l.id)).toBe(false);expect(result.layers.some(l=>l.id===take.rigId)).toBe(true);expect(doc.layers.every(l=>l.visible)).toBe(true);
});
