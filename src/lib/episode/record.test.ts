import {it,expect,vi,afterEach} from 'vitest';
import {recordDialogue} from './record';
afterEach(()=>vi.unstubAllGlobals());
it('closes a late microphone stream after permission was cancelled, without recording',async()=>{let finish!:(v:any)=>void;const stop=vi.fn();vi.stubGlobal('navigator',{mediaDevices:{getUserMedia:()=>new Promise(r=>finish=r)}});vi.stubGlobal('MediaRecorder',class{});const c=new AbortController(),pending=recordDialogue(c.signal);c.abort();await expect(pending).rejects.toMatchObject({name:'AbortError'});finish({getTracks:()=>[{stop}]});await Promise.resolve();expect(stop).toHaveBeenCalledOnce();});
it('offers device-recording import when microphone recording is unavailable',async()=>{vi.stubGlobal('navigator',{});await expect(recordDialogue(new AbortController().signal)).rejects.toThrow(/import/);});
