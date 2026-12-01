import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fileSave } from 'browser-fs-access';
import { deliveryMessage, KINDS, saveBlob } from './save';
vi.mock('browser-fs-access',()=>({fileSave:vi.fn()}));
describe('export delivery feedback',()=>{
  beforeEach(()=>vi.mocked(fileSave).mockReset());
  it('reports native file completion and browser download dispatch separately',async()=>{
    const blob=new Blob(['<svg/>'],{type:KINDS.svg.mime});
    vi.mocked(fileSave).mockResolvedValueOnce({name:'Chosen name.svg'} as FileSystemFileHandle);
    expect(await saveBlob(blob,'Scene.svg',KINDS.svg)).toEqual({delivery:'saved',fileName:'Chosen name.svg'});
    vi.mocked(fileSave).mockResolvedValueOnce(null);
    expect(await saveBlob(blob,'Scene.svg',KINDS.svg)).toEqual({delivery:'download',fileName:'Scene.svg'});
    expect(deliveryMessage('Scene.svg','saved')).toBe('Saved Scene.svg.');
    expect(deliveryMessage('Scene.svg','download')).toContain('Check Downloads or Files to confirm it finished.');
  });
  it('does not turn cancellation or a failed export into success',async()=>{
    vi.mocked(fileSave).mockRejectedValueOnce(new DOMException('Cancelled','AbortError'));
    expect(await saveBlob(new Blob(),'Scene.mp4',KINDS.mp4)).toBeNull();
    vi.mocked(fileSave).mockRejectedValueOnce(new Error('No space'));
    await expect(saveBlob(new Blob(),'Scene.mp4',KINDS.mp4)).rejects.toThrow('No space');
  });
});
