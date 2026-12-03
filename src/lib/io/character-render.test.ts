import {beforeEach,describe,it,expect,vi} from 'vitest';
import type {Symbol} from '$lib/core/types';
import {makeDoc} from '$lib/editor/editor';
import {characterDemo} from '$lib/rig/character-demo';
import {characterLayers} from '$lib/rig/character';
import {currentLibrary,setLibrary} from '$lib/render/frame';
import {frameCanvas,prepareExport} from './render';
import {prepareCharacterRenderer} from './character-render';
import {makeEpisode} from '$lib/episode/model';
import {validateCharacterAssets} from './character-profiles';
import {usedAssets} from '$lib/core/assets';
vi.mock('./render',async original=>({...await original<typeof import('./render')>(),prepareExport:vi.fn(),frameCanvas:vi.fn()}));
function fixture(){const doc=makeDoc(640,360,24),demo=characterDemo(640,360);doc.layers=demo.layers;doc.symbols={other:{id:'other',name:'Existing unrelated symbol',kind:'graphic',layers:[]}};return{doc,layers:characterLayers(doc,demo.rigId)};}
beforeEach(()=>{vi.mocked(prepareExport).mockReset();vi.mocked(frameCanvas).mockImplementation((_doc,width,height)=>({canvas:{} as HTMLCanvasElement,ctx:{} as CanvasRenderingContext2D,width,height,draw(){setLibrary({});}}));});
describe('bounded character preview preserves the existing stage library',()=>{
 it('restores the current project library during and after a delayed isolated decode and every draw',async()=>{
  const{doc,layers}=fixture();let live=doc.symbols,finish!:()=>void;setLibrary(live);vi.mocked(prepareExport).mockImplementation(async isolated=>{setLibrary(isolated.symbols);await new Promise<void>(r=>finish=r);});
  const pending=prepareCharacterRenderer(doc,layers,new AbortController().signal,()=>live);expect(currentLibrary()).toBe(live);live={next:{id:'next',name:'Newer project symbol',kind:'graphic',layers:[]}};finish();const renderer=await pending;expect(currentLibrary()).toBe(live);expect(renderer.width).toBe(512);expect(renderer.height).toBe(288);renderer.draw(0);expect(currentLibrary()).toBe(live);
 });
 it('cancels decoding promptly and leaves the newest project library intact',async()=>{
  const{doc,layers}=fixture(),controller=new AbortController();let finish!:()=>void;const live:Record<string,Symbol>={newer:{id:'newer',name:'Keep',kind:'graphic',layers:[]}};vi.mocked(prepareExport).mockImplementation(()=>new Promise<void>(r=>finish=r));const pending=prepareCharacterRenderer(doc,layers,controller.signal,()=>live);controller.abort();await expect(pending).rejects.toMatchObject({name:'AbortError'});finish();await Promise.resolve();expect(currentLibrary()).toBe(live);
 });
 it('excludes unrelated scene/library images before native decode',async()=>{
  const{doc,layers}=fixture();doc.assets.unrelated={id:'unrelated',type:'image',name:'Unrelated huge source',data:'not an embedded image'};vi.mocked(prepareExport).mockResolvedValue();await prepareCharacterRenderer(doc,layers,new AbortController().signal);expect(vi.mocked(prepareExport).mock.calls[0][0].assets).toEqual({});expect(doc.assets.unrelated.data).toBe('not an embedded image');
 });
});

it('keeps an isolated character preview in native scene space when the project has a Director camera',async()=>{const{doc,layers}=fixture();doc.director={shots:[{id:'close',name:'Close',from:0,to:0,transition:'cut',transitionFrames:0,followRigId:null,keys:[{frame:0,x:200,y:100,zoom:3,roll:20,ease:'linear'}]}],parallax:{},impacts:[]};vi.mocked(prepareExport).mockResolvedValue();await prepareCharacterRenderer(doc,layers,new AbortController().signal);expect(vi.mocked(frameCanvas).mock.calls[0][0].director).toBeUndefined();expect(doc.director.shots[0].keys[0].zoom).toBe(3);});
it.each([false,true])('retains full episode sound while excluding it from native Character/Pro preview validation (library %s)',async includeLibrary=>{const{doc,layers}=fixture();doc.episode=makeEpisode(doc);doc.assets.sound={id:'sound',type:'audio',name:'Original dialogue',data:'data:audio/wav;base64,AQID'};doc.episode.audio=[{id:'clip',name:'Dialogue',asset:'sound',kind:'dialogue',sceneId:null,start:0,offset:0,duration:1,gain:1,muted:false}];doc.automation={sources:[],music:[doc.episode.audio[0]],dialogue:[]} as any;expect(()=>validateCharacterAssets(doc)).not.toThrow();vi.mocked(prepareExport).mockResolvedValue();await prepareCharacterRenderer(doc,layers,new AbortController().signal,()=>doc.symbols,includeLibrary);const isolated=vi.mocked(prepareExport).mock.calls[0][0];expect(isolated.episode).toBeUndefined();expect(isolated.automation).toBeUndefined();expect(isolated.assets.sound).toBeUndefined();expect(usedAssets(doc).has('sound')).toBe(true);expect(doc.episode.audio[0].asset).toBe('sound');});
