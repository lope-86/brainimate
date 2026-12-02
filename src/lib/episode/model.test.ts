import {it,expect} from 'vitest';
import {makeDoc} from '$lib/editor/editor';
import {makeImageItem} from '$lib/core/items';
import {makeAsset,usedAssets} from '$lib/core/assets';
import {serialize,parse} from '$lib/io/project';
import {createEpisodeDemo} from './demo';
import {currentEpisode,makeEpisode,episodeLayout,episodeLength,locateEpisodeFrame,sanitizeEpisode,clipStart,lipSceneDoc,mouthTargets} from './model';
import {createDirectorDemo} from '$lib/director/demo';

it('maps consecutive mixed-rate scenes, holds, reorder and frame boundaries without changing native timing',()=>{
 const doc=makeDoc(100,100,24),e=makeEpisode(doc);e.scenes[0].frames=48;e.scenes[0].content.layers[0].length=48;
 const b=makeDoc(200,100,12);b.layers[0].length=12;e.scenes.push({id:'b',name:'Second',frames:24,content:b,lips:[]});
 expect(episodeLayout(e).map(r=>[r.from,r.to])).toEqual([[0,47],[48,71]]);expect(episodeLength(e)).toBe(72);expect(locateEpisodeFrame(e,47).frame).toBe(47);expect(locateEpisodeFrame(e,48).frame).toBe(0);expect(locateEpisodeFrame(e,71).frame).toBe(11);expect(locateEpisodeFrame(e,999).scene.id).toBe('b');
 e.scenes.reverse();expect(locateEpisodeFrame(e,24).scene.id).not.toBe('b');
});
it('uses current root scene edits without losing inactive scenes or changing the original snapshot',()=>{const doc=makeDoc(100,100,24);doc.episode=makeEpisode(doc);doc.layers=[{...doc.layers[0],name:'Newer artwork'}];const e=currentEpisode(doc);expect(e.scenes[0].content.layers[0].name).toBe('Newer artwork');expect(doc.episode.scenes[0].content.layers[0].name).toBe('Layer 1');});
it('retains originals used only by inactive scenes, library and audio in the native ZIP',async()=>{
 const d=makeDoc(32,32,24),image=makeAsset('image','Exact source','data:image/png;base64,AQID'),sound=makeAsset('audio','Original WAV','data:audio/wav;base64,BAUG');d.assets={[image.id]:image,[sound.id]:sound};d.episode=makeEpisode(d);const other=makeDoc(32,32,24);other.layers[0].keyframes[0].items=[makeImageItem(image.id,'Picture',32,32)];d.episode.scenes.push({id:'inactive',name:'Inactive',frames:24,content:other,lips:[]});d.episode.library=[{id:'library',name:'Reusable',kind:'background',content:other}];d.episode.audio=[{id:'clip',name:'Dialogue',asset:sound.id,kind:'dialogue',sceneId:'inactive',start:0,offset:0,duration:1,gain:1,muted:false}];
 expect([...usedAssets(d)]).toEqual(expect.arrayContaining([image.id,sound.id]));const loaded=(await parse(serialize(d))).doc;expect(loaded.assets).toEqual(d.assets);expect(loaded.episode!.audio).toEqual(d.episode.audio);expect(loaded.episode!.library[0].content.layers).toEqual(other.layers);
});
it('rejects invalid/oversized episode metadata and missing audio instead of dropping work silently',()=>{
 const d=makeDoc(32,32,24),e=makeEpisode(d);for(const bad of [{...e,version:2},{...e,scenes:[]},{...e,active:'missing'},{...e,scenes:[...e.scenes,...e.scenes]},{...e,scenes:[{...e.scenes[0],frames:999999}]},{...e,audio:[{id:'bad',asset:'missing'}]}])expect(()=>sanitizeEpisode(bad,d)).toThrow();expect(sanitizeEpisode(e,d).scenes).toHaveLength(1);
});
it('does not copy the active output camera onto a scene without one',()=>{const d=makeDoc(32,32,24),e=makeEpisode(d);d.director={shots:[{id:'cam',name:'Camera',from:0,to:0,transition:'cut',transitionFrames:0,followRigId:null,keys:[{frame:0,x:16,y:16,zoom:2,roll:0,ease:'smooth'}]}],parallax:{},impacts:[]};expect(sanitizeEpisode(e,d).scenes[0].content.director).toBeUndefined();});
it('moves scene-anchored audio with reorder while global music stays on episode time',()=>{const d=makeDoc(32,32,24),e=makeEpisode(d);e.scenes[0].frames=48;e.scenes.push({...e.scenes[0],id:'b',frames:24});const c={sceneId:'b',start:.5} as any;expect(clipStart(e,c)).toBe(2.5);e.scenes.reverse();expect(clipStart(e,c)).toBe(.5);expect(clipStart(e,{...c,sceneId:null})).toBe(.5);});
it('keeps the approved action exactly, builds 18 continuous seconds and persists editable cues/tracks/library',async()=>{
 const demo=await createEpisodeDemo(new AbortController().signal),e=demo.episode!,source=await createDirectorDemo();expect(episodeLength(e)/e.fps).toBe(18);expect(e.scenes).toHaveLength(3);expect(e.audio.map(c=>c.kind)).toEqual(expect.arrayContaining(['music','dialogue','sfx']));expect(e.library.map(c=>c.kind)).toEqual(['character','background','animation']);expect(e.scenes[2].lips.length).toBeGreaterThan(3);
 const rigData=(layers:typeof demo.layers)=>layers.filter(l=>l.type==='rig').map(l=>({bones:l.bones.map(({id,parent,...b})=>({...b,parent:parent?l.bones.findIndex(b=>b.id===parent):null})),keys:l.keyframes.map(k=>({frame:k.frame,poses:l.bones.map(b=>k.pose[b.id])}))}));expect(rigData(e.scenes[1].content.layers)).toEqual(rigData(source.layers));
 const loaded=(await parse(serialize(demo))).doc;expect(loaded.episode!.audio).toEqual(e.audio);expect(loaded.episode!.scenes[2].lips).toEqual(e.scenes[2].lips);expect(loaded.assets).toEqual(demo.assets);
 const closing={...demo,...e.scenes[2].content},before=JSON.stringify(closing),cue=e.scenes[2].lips[0];expect(mouthTargets(e.scenes[2].content).length).toBe(2);const posed=lipSceneDoc(closing,[cue],cue.from);expect(posed.layers).not.toEqual(closing.layers);expect(JSON.stringify(closing)).toBe(before);expect(lipSceneDoc(closing,[cue],0)).toBe(closing);
},15000);
it('cancels demo generation without returning a partial episode',async()=>{const a=new AbortController();a.abort();await expect(createEpisodeDemo(a.signal)).rejects.toMatchObject({name:'AbortError'});});
