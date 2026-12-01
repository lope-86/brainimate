import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { pickProjectFile } from './picker';
function fakeInput() {
  return Object.assign(new EventTarget(),{type:'',multiple:true,hidden:false,accept:'',files:[] as File[],click:vi.fn(),remove:vi.fn()});
}
describe('unfiltered project picker',()=>{
  let input:ReturnType<typeof fakeInput>;
  beforeEach(()=>{
    input=fakeInput();
    vi.stubGlobal('document',{createElement:()=>input,body:{append:vi.fn()}});
  });
  afterEach(()=>vi.unstubAllGlobals());
  it('opens immediately within the gesture, leaves accept empty and resolves the selected custom-extension file',async()=>{
    const selecting=pickProjectFile();
    expect(input.click).toHaveBeenCalledOnce();
    expect(input.accept).toBe('');
    expect(input.multiple).toBe(false);
    const file=new File(['content'],'Work.brainimate',{type:'application/octet-stream'});
    input.files=[file];input.dispatchEvent(new Event('change'));
    expect(await selecting).toBe(file);
    expect(input.remove).toHaveBeenCalledOnce();
  });
  it('rejects cancellation or an empty selection and cleans up for a later attempt',async()=>{
    for(const type of ['cancel','change']){
      const selecting=pickProjectFile();const result=expect(selecting).rejects.toMatchObject({name:'AbortError'});
      input.dispatchEvent(new Event(type));await result;
    }
    expect(input.remove).toHaveBeenCalledTimes(2);
  });
  it('recovers on another explicit Open if the browser omits the previous cancel event',async()=>{
    const first=pickProjectFile();const cancelled=expect(first).rejects.toMatchObject({name:'AbortError'});
    const second=pickProjectFile();await cancelled;
    const file=new File(['content'],'Work.zip');input.files=[file];input.dispatchEvent(new Event('change'));
    expect(await second).toBe(file);
  });
  it('cleans up a rejected browser gesture and permits retry',async()=>{
    input.click.mockImplementationOnce(()=>{throw new Error('Gesture rejected');});
    await expect(pickProjectFile()).rejects.toThrow('Gesture rejected');
    const retry=pickProjectFile();const result=expect(retry).rejects.toMatchObject({name:'AbortError'});input.dispatchEvent(new Event('cancel'));await result;
  });
});
