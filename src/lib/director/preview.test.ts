import {beforeEach,it,expect,vi} from 'vitest';
import {makeDoc} from '$lib/editor/editor';
import {setLibrary,currentLibrary} from '$lib/render/frame';
import {prepareExport,frameCanvas} from '$lib/io/render';
import {prepareDirectorRenderer} from './preview';
vi.mock('$lib/io/render',async original=>({...await original<typeof import('$lib/io/render')>(),prepareExport:vi.fn(),frameCanvas:vi.fn()}));
beforeEach(()=>{vi.mocked(prepareExport).mockReset();vi.mocked(frameCanvas).mockImplementation((_doc,width,height)=>({width,height,canvas:{} as any,ctx:{} as any,draw(){setLibrary({});}}));});
it('restores the latest stage library during decode, after document replacement and after every camera draw',async()=>{const doc=makeDoc(640,360,24);let live=doc.symbols,finish!:()=>void;vi.mocked(prepareExport).mockImplementation(async d=>{setLibrary(d.symbols);await new Promise<void>(r=>finish=r);});const pending=prepareDirectorRenderer(doc,new AbortController().signal,()=>live);expect(currentLibrary()).toBe(live);live={keep:{id:'keep',name:'New doc',kind:'graphic',layers:[]}};finish();const render=await pending;expect(render.width).toBe(640);render.draw(40);expect(currentLibrary()).toBe(live);});
it('aborts delayed decode while retaining the latest project library',async()=>{const doc=makeDoc(640,360,24),a=new AbortController();let finish!:()=>void;vi.mocked(prepareExport).mockImplementation(()=>new Promise<void>(r=>finish=r));const live=doc.symbols,pending=prepareDirectorRenderer(doc,a.signal,()=>live);a.abort();await expect(pending).rejects.toMatchObject({name:'AbortError'});finish();expect(currentLibrary()).toBe(live);});
