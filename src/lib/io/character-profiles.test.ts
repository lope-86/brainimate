import {afterEach,beforeEach,describe,it,expect,vi} from 'vitest';
import {zipSync,strToU8} from 'fflate';
import {get} from 'svelte/store';
import {fileSave} from 'browser-fs-access';
import {makeAsset} from '$lib/core/assets';
import {makeImageItem,makeTextItem} from '$lib/core/items';
import {defaultStyle} from '$lib/core/style';
import {editor} from '$lib/editor/editor';
import {addCharacterDemo,saveCharacterProfile} from '$lib/editor/characters';
import {setGroup} from '$lib/stores/preferences';
import {dirty} from '$lib/stores/app';
import {createDocument,save,saving} from './files';
import {packDoc} from './project';
import {pickProjectFile} from './picker';
import {characterProfileProject,chooseCharacterProfile,downloadCharacterProfile,mergeCharacterProfile,readCharacterProfile,validateCharacterAssets} from './character-profiles';
vi.mock('./picker',()=>({pickProjectFile:vi.fn()}));vi.mock('browser-fs-access',()=>({fileSave:vi.fn(),fileOpen:vi.fn(),supported:false}));
beforeEach(()=>{createDocument(640,360,24);setGroup('general',{autosave:false});vi.mocked(fileSave).mockReset();vi.mocked(pickProjectFile).mockReset();saving.set(false);});afterEach(()=>vi.restoreAllMocks());
function source(){const id=addCharacterDemo(),profile=saveCharacterProfile(id,'Portable Aki'),doc=characterProfileProject(editor.doc,profile);return{doc,profile};}
describe('local portable character profiles and asset budgets',()=>{
 it('round trips an ordinary v1 brainIMATE/ZIP with editable rig, profile and original artwork',()=>{const{doc,profile}=source(),back=readCharacterProfile(packDoc(doc));expect(back.doc.layers).toEqual(doc.layers);expect(back.profile).toEqual(doc.symbols[profile]);});
 it('rejects unrelated projects, oversized archives and invalid native artwork before mutation',()=>{
  const before=editor.doc;expect(()=>readCharacterProfile(packDoc(editor.doc))).toThrow(/exactly one/);expect(()=>readCharacterProfile(new Uint8Array(16*1024*1024+1))).toThrow(/16 MiB/);
  expect(()=>readCharacterProfile(zipSync({'document.json':strToU8(' '.repeat(2*1024*1024+1))}))).toThrow(/budget/);const{doc}=source();const profile=Object.values(doc.symbols)[0],item=profile.layers[0].keyframes[0].items[0];if(item.type==='group'&&item.children[0].type==='path')item.children[0].path.anchors[0].x=NaN;expect(()=>readCharacterProfile(packDoc(doc))).toThrow(/anchor/);expect(before.layers[0].name).toBe('Layer 1');
 });
 it('merges profile images by content without replacing existing colliding asset IDs',()=>{
  const{doc,profile}=source(),rig=doc.symbols[profile].layers.find(l=>l.type==='rig')!,asset=makeAsset('image','Cutout.png','data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='),item=makeImageItem(asset.id,'Original cutout',1,1);item.skin={rigid:rig.character!.roles.head!,weights:[]};doc.assets[asset.id]=asset;doc.symbols[profile].layers[0].keyframes[0].items.push(item);const current=structuredClone(doc);current.assets[asset.id]={...asset,data:asset.data+'AAAA'};const before=structuredClone(current),merged=mergeCharacterProfile(current,doc,doc.symbols[profile]);expect(current).toEqual(before);expect(Object.values(merged.assets)[0].data).toBe(asset.data);expect(Object.keys(merged.assets)[0]).not.toBe(asset.id);
 });
 it('rejects conflicting font families and excessive decoded image budgets',()=>{
  const{doc,profile}=source(),font=makeAsset('font','Collision','data:font/woff;base64,AAAA');doc.assets[font.id]=font;const head=doc.symbols[profile].layers[0].keyframes[0].items[0];if(head.type==='group'){const text=makeTextItem('A','Collision',10,defaultStyle());head.children.push(text);}
  const current=structuredClone(doc);current.assets['existing']={...font,id:'existing',data:'data:font/woff;base64,BBBB'};expect(()=>mergeCharacterProfile(current,doc,doc.symbols[profile])).toThrow(/conflicts/);
  const raw=new Uint8Array(33);raw.set([137,80,78,71,13,10,26,10]);raw.set([0,0,0,13,73,72,68,82],8);new DataView(raw.buffer).setUint32(16,6000);new DataView(raw.buffer).setUint32(20,6000);const image=makeAsset('image','Huge.png','data:image/png;base64,'+btoa(String.fromCharCode(...raw))),item=makeImageItem(image.id,'Huge',1,1);doc.layers[0].keyframes[0].items.push(item);doc.assets[image.id]=image;expect(()=>validateCharacterAssets(doc)).toThrow(/decode exceeds/);
 });
 it('uses the unfiltered picker and preserves newer edits if the project changes during selection',async()=>{
  const{doc}=source(),file=new File([packDoc(doc) as Uint8Array<ArrayBuffer>],'Aki.zip');createDocument(640,360,24);vi.mocked(pickProjectFile).mockResolvedValueOnce(file);await chooseCharacterProfile();expect(Object.values(editor.doc.symbols).filter(s=>s.character)).toHaveLength(1);
  let resolve!:(f:File)=>void;vi.mocked(pickProjectFile).mockImplementationOnce(()=>new Promise(r=>resolve=r));const pending=chooseCharacterProfile();editor.commit('Newer edit',d=>{d.name='Keep newer';});resolve(file);await expect(pending).rejects.toThrow(/changed/);expect(editor.doc.name).toBe('Keep newer');
 });
 it('cancels profile selection without a late import',async()=>{
  let finish!:(f:File)=>void;vi.mocked(pickProjectFile).mockImplementationOnce(()=>new Promise(r=>finish=r));const before=editor.doc,c=new AbortController(),work=chooseCharacterProfile(c.signal);c.abort();await expect(work).rejects.toMatchObject({name:'AbortError'});finish(new File(['bad'],'late.zip'));await Promise.resolve();expect(editor.doc).toBe(before);
 });
 it('never starts a download that would exceed its own profile re-import document budget',async()=>{
  const{profile}=source();editor.commit('Large native key library',d=>{const rig=d.symbols[profile].layers.find(l=>l.type==='rig')!,base=rig.bones[0];for(let n=rig.bones.length;n<64;n++)rig.bones.push({...base,bind:[...base.bind],id:'extra-'+n,parent:base.id,x:1,y:0,length:1});rig.length=600;rig.keyframes=Array.from({length:600},(_,frame)=>({frame,items:[],pose:Object.fromEntries(rig.bones.map(b=>[b.id,{rotation:.123456789012345,x:0,y:0,scale:1}])),tween:null,label:'Large editable pose'}));});
  const before=editor.doc;await expect(downloadCharacterProfile(profile)).rejects.toThrow(/budget/);expect(fileSave).not.toHaveBeenCalled();expect(editor.doc).toBe(before);expect(get(dirty)).toBe(true);
 });
 it('blocks overlapping project/profile saves and never marks current artwork clean or renames it',async()=>{
  const{profile}=source(),before=editor.doc;let finish!:(h:FileSystemFileHandle|null)=>void;vi.mocked(fileSave).mockImplementationOnce(()=>new Promise(r=>finish=r));const work=downloadCharacterProfile(profile);expect(get(saving)).toBe(true);expect(await save()).toBe(false);await expect(downloadCharacterProfile(profile)).rejects.toThrow(/in progress/);finish(null);await work;expect(editor.doc).toBe(before);expect(get(dirty)).toBe(true);expect(get(saving)).toBe(false);
 });
});
