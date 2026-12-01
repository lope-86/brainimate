import { describe, expect, it, vi } from 'vitest';
import { numericalOrder, imageHeader, prepareSequence } from './image-sequence';
import { readPicture } from '$lib/editor/importer';
import { bytesDataUrl } from './project';
vi.mock('$lib/editor/importer', () => ({ readPicture: vi.fn(async (file: Blob) => ({ data: bytesDataUrl(new Uint8Array(await file.arrayBuffer()), file.type), width: 10, height: 20 })) }));
function png(width = 10, height = 20) {
  const data = new Uint8Array(24); data.set([137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82]);
  const view = new DataView(data.buffer); view.setUint32(16,width); view.setUint32(20,height); return data;
}
describe('bounded image sequence preparation', () => {
  it('sorts numerically and keeps ties and the input list stable', () => {
    const files = ['art10.png','art2.png','art1.png','ART2.png'].map(name => ({name}));
    expect(numericalOrder(files).map(f=>f.name)).toEqual(['art1.png','art2.png','ART2.png','art10.png']);
    expect(files[0].name).toBe('art10.png');
  });
  it('identifies source headers even with missing or incorrect filename MIME', async () => {
    expect(imageHeader(png())).toEqual({mime:'image/png',width:10,height:20});
    const jpeg = new Uint8Array([255,216,255,224,0,4,0,0,255,194,0,8,8,0,20,0,10,1]);
    expect(imageHeader(jpeg)).toEqual({mime:'image/jpeg',width:10,height:20});
    const result = await prepareSequence([new File([png()], 'art2.JPG', {type:'application/octet-stream'}),new File([jpeg], 'art1', {type:''})]);
    expect(result.errors).toEqual([]);
    expect(result.images.map(i=>i.name)).toEqual(['art1','art2.JPG']);
    expect(result.images[1].data).toBe(bytesDataUrl(png(),'image/png'));
  });
  it('rejects corrupt and unsupported headers safely, and preserves other valid files', async () => {
    for (const bytes of [new Uint8Array(),new Uint8Array([255,216,255,192,255,255]),new TextEncoder().encode('GIF89a')]) expect(()=>imageHeader(bytes)).toThrow(/PNG or JPEG/);
    const result = await prepareSequence([new File(['nope'],'art1.heic'),new File([png()],'art2.png')]);
    expect(result.images).toHaveLength(1);
    expect(result.errors[0]).toContain('art1.heic');
  });
  it('checks batch and decoded budgets before allocation, skipping oversized sources', async () => {
    await expect(prepareSequence(Array(121).fill(new File([], 'a')))).rejects.toThrow(/120/);
    await expect(prepareSequence([{size:65*1024*1024}] as File[])).rejects.toThrow(/64 MiB/);
    vi.mocked(readPicture).mockClear();
    const result = await prepareSequence([new File([png(6000,4000)],'1.png'),new File([png(6000,4000)],'2.png'),new File([png(10000,10000)],'3.png')]);
    expect(result.images).toHaveLength(1);
    expect(result.errors).toHaveLength(2);
    expect(readPicture).toHaveBeenCalledTimes(1);
  });
  it('cancels between files, returning no partial batch to the editor', async () => {
    const controller = new AbortController();
    await expect(prepareSequence([new File([png()],'1.png'),new File([png()],'2.png')], {signal:controller.signal,onprogress:()=>controller.abort()})).rejects.toMatchObject({name:'AbortError'});
  });
});
