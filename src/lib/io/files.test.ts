import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fileOpen, fileSave } from 'browser-fs-access';
import { get } from 'svelte/store';
import { editor, makeDoc } from '$lib/editor/editor';
import { makePathItem } from '$lib/core/items';
import { rectPath } from '$lib/core/shapes';
import { defaultStyle } from '$lib/core/style';
import { dialog, dirty, toasts } from '$lib/stores/app';
import { closeDocument, confirmDiscard, createDocument, isProjectFile, openDocument, openFile, openRecent, restoreAutosave, save, saveAs } from './files';
import { bytesDataUrl, packDoc, parse, serialize } from './project';
import { makeAsset } from '$lib/core/assets';
import { makeImageItem } from '$lib/core/items';
import { zipSync, strToU8 } from 'fflate';
import * as autosave from './autosave';
import { pickProjectFile } from './picker';
vi.mock('./picker',()=>({pickProjectFile:vi.fn()}));

const fsCapability = vi.hoisted(() => ({ native: false }));
vi.mock('browser-fs-access', () => ({ fileOpen: vi.fn(), fileSave: vi.fn(), get supported() { return fsCapability.native; } }));

function pendingSave() {
  let finish!: (handle: FileSystemFileHandle | null) => void;
  vi.mocked(fileSave).mockImplementationOnce(() => new Promise((resolve) => (finish = resolve)));
  const result = save();
  return { result, finish };
}

function edit() {
  editor.insertItem(editor.activeLayer()!.id, makePathItem('Rect', rectPath(0, 0, 10, 10), defaultStyle()));
}
it('keeps newer edits when a slow project read finishes after them',async()=>{createDocument(320,240,24);const bytes=packDoc(makeDoc(640,360,24));let finish!:(v:ArrayBuffer)=>void;const file={name:'Slow.brainimate',arrayBuffer:()=>new Promise<ArrayBuffer>(r=>finish=r)} as File,pending=openFile(file);edit();const newer=editor.doc;finish(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength) as ArrayBuffer);expect(await pending).toBe(false);expect(editor.doc).toBe(newer);});

function confirmNow() {
  const d = get(dialog);
  if (d?.kind !== 'confirm') throw new Error('no question was asked');
  dialog.set(null);
  d.onconfirm();
}

describe('document files', () => {
  beforeEach(() => {
    createDocument(800, 600, 24);
    dialog.set(null);
    toasts.set([]);
    vi.mocked(fileSave).mockReset();
    vi.mocked(fileOpen).mockReset();
    fsCapability.native = false;
    vi.mocked(pickProjectFile).mockReset();
    vi.spyOn(autosave, 'clearAutosave').mockResolvedValue();
  });

  afterEach(() => vi.restoreAllMocks());

  it('keeps new edits dirty and recoverable while an earlier version finishes saving', async () => {
    edit();
    const saving = pendingSave();
    edit();
    const handle = { name: 'Saved.brainimate' } as FileSystemFileHandle;
    saving.finish(handle);

    expect(await saving.result).toBe(true);
    const written = await parse(vi.mocked(fileSave).mock.calls[0][0] as Blob);
    expect(written.doc.layers[0].keyframes[0].items).toHaveLength(1);
    expect(editor.layerItems(editor.doc.layers[0])).toHaveLength(2);
    expect(editor.doc.name).toBe('Saved');
    expect(get(dirty)).toBe(true);
    expect(autosave.clearAutosave).not.toHaveBeenCalled();
    expect(get(toasts).at(-1)?.message).toContain('Newer edits still need saving.');

    vi.mocked(fileSave).mockResolvedValueOnce(handle);
    expect(await save()).toBe(true);
    expect(vi.mocked(fileSave).mock.calls[1][2]).toBe(handle);
    expect(get(dirty)).toBe(false);
    expect(autosave.clearAutosave).toHaveBeenCalledOnce();
  });

  it('does not rename another document, replace its file handle or clear its recovery copy', async () => {
    edit();
    const saving = pendingSave();
    createDocument(320, 240, 12);
    editor.setName('Another scene');
    edit();
    saving.finish({ name: 'First scene.brainimate' } as FileSystemFileHandle);

    expect(await saving.result).toBe(true);
    expect(editor.doc.name).toBe('Another scene');
    expect(editor.doc.width).toBe(320);
    expect(get(dirty)).toBe(true);
    expect(autosave.clearAutosave).not.toHaveBeenCalled();
    expect(get(toasts).at(-1)?.message).toBe('Saved First scene.brainimate.');

    vi.mocked(fileSave).mockResolvedValueOnce(null);
    expect(await save()).toBe(true);
    expect(vi.mocked(fileSave).mock.calls[1][2]).toBeNull();
  });

  it('rejects overlapping Save and Save As without queuing a stale overwrite', async () => {
    edit();
    const first = pendingSave();
    edit();
    expect(await save()).toBe(false);
    expect(await saveAs()).toBe(false);
    expect(vi.mocked(fileSave)).toHaveBeenCalledOnce();
    first.finish(null);
    expect(await first.result).toBe(true);
    expect(get(dirty)).toBe(true);
    vi.mocked(fileSave).mockResolvedValueOnce(null);
    expect(await save()).toBe(true);
    expect(get(dirty)).toBe(false);
  });

  it('unlocks saving after a cancelled or failed picker without clearing edits', async () => {
    edit();
    vi.mocked(fileSave).mockRejectedValueOnce(new DOMException('Cancelled', 'AbortError'));
    expect(await save()).toBe(false);
    expect(get(dirty)).toBe(true);
    vi.mocked(fileSave).mockRejectedValueOnce(new Error('Disk full'));
    expect(await save()).toBe(false);
    expect(get(dirty)).toBe(true);
    vi.mocked(fileSave).mockResolvedValueOnce(null);
    expect(await save()).toBe(true);
    expect(get(dirty)).toBe(false);
  });

  it('recognizes project archive candidates without trusting their contents', () => {
    expect(isProjectFile({ name: 'walk.BRAINIMATE' })).toBe(true);
    expect(isProjectFile({ name: 'walk.json' })).toBe(false);
    expect(isProjectFile({ name: 'walk.ZIP' })).toBe(true);
    expect(isProjectFile({ name: 'walk', type: 'application/zip' })).toBe(true);
    expect(isProjectFile({ name: 'walk.png', type: 'image/png' })).toBe(false);
  });

  it('runs at once on a clean document and asks first on a dirty one', () => {
    let runs = 0;
    confirmDiscard(() => runs++);
    expect(runs).toBe(1);
    edit();
    expect(get(dirty)).toBe(true);
    confirmDiscard(() => runs++, 'Open walk.brainimate');
    expect(runs).toBe(1);
    expect(get(dialog)).toMatchObject({ kind: 'confirm', confirm: 'Discard changes' });
    confirmNow();
    expect(runs).toBe(2);
  });

  it('creates a document from a preset and closes the dialog', () => {
    dialog.set({ kind: 'new-doc' });
    createDocument(1080, 1080, 30, '#000000');
    expect([editor.doc.width, editor.doc.height, editor.doc.fps, editor.doc.bg]).toEqual([1080, 1080, 30, '#000000']);
    expect(get(dialog)).toBeNull();
    expect(get(dirty)).toBe(false);
  });

  it('closes back to the welcome dialog after the question', () => {
    edit();
    closeDocument();
    confirmNow();
    expect(get(dialog)?.kind).toBe('welcome');
    expect(get(dirty)).toBe(false);
    expect(editor.layerItems(editor.doc.layers[0])).toHaveLength(0);
  });

  it('opens a file, names an untitled document after it and says when a newer version made it', async () => {
    const doc = makeDoc(320, 200, 12);
    doc.layers[0].keyframes[0].items.push(makePathItem('Rect', rectPath(0, 0, 5, 5), defaultStyle()));
    dialog.set({ kind: 'welcome' });
    expect(await openFile(new File([serialize(doc)], 'Bounce.brainimate'))).toBe(true);
    expect(editor.doc.name).toBe('Bounce');
    expect(editor.doc.width).toBe(320);
    expect(editor.layerItems(editor.doc.layers[0])).toHaveLength(1);
    expect(get(dialog)).toBeNull();
    expect(get(dirty)).toBe(false);

    const newer = new File([JSON.stringify({ ...doc, version: 2, name: 'Later' })], 'later.json');
    expect(await openFile(newer)).toBe(true);
    expect(editor.doc.name).toBe('Later');
    expect(get(toasts).some((t) => t.type === 'warning' && t.message.includes('newer version'))).toBe(true);
  });

  it('keeps the document when a file cannot be read', async () => {
    edit();
    const before = editor.doc;
    expect(await openFile(new File(['not a drawing'], 'notes.json'))).toBe(false);
    expect(editor.doc).toBe(before);
    expect(get(toasts).some((t) => t.type === 'error')).toBe(true);
  });

  it('uses an unrestricted legacy picker so custom project extensions are selectable', async () => {
    vi.mocked(pickProjectFile).mockRejectedValueOnce(new DOMException('Cancelled', 'AbortError'));
    openDocument();
    await vi.waitFor(() => expect(get(toasts).at(-1)?.message).toContain('Open cancelled'));
    expect(pickProjectFile).toHaveBeenCalledOnce();
    expect(fileOpen).not.toHaveBeenCalled();
    expect(editor.doc.layers).toHaveLength(1);
  });

  it('retains native desktop filtering including ZIP and a usable all-files option', async () => {
    fsCapability.native = true;
    vi.mocked(fileOpen).mockRejectedValueOnce(new DOMException('Cancelled', 'AbortError'));
    openDocument();
    await vi.waitFor(() => expect(get(toasts).at(-1)?.message).toContain('Open cancelled'));
    expect(vi.mocked(fileOpen).mock.calls[0][0]).toMatchObject({extensions:['.brainimate','.zip','.json']});
    expect(vi.mocked(fileOpen).mock.calls[0][0]).not.toMatchObject({excludeAcceptAllOption:true});
  });

  it('opens a valid ZIP unchanged, preserving images, geometry, key timing, holds and layers', async () => {
    const doc = makeDoc(640,360,30);
    const data = bytesDataUrl(new Uint8Array([137,80,78,71,13,10,26,10]),'image/png');
    const asset = makeAsset('image','Original.png',data);
    doc.assets[asset.id] = asset;
    doc.layers[0].imageSequence = {version:1,artworkFps:12};
    const key = doc.layers[0].keyframes[0];
    key.items.push(makeImageItem(asset.id,'Original.png',1920,1080));
    doc.layers[0].keyframes.push({...key,frame:7,label:'Hold'});
    doc.layers[0].length=12;
    const expected = structuredClone(doc);
    expect(await openFile(new File([packDoc(doc) as Uint8Array<ArrayBuffer>],'Walk.brainimate.zip'),{name:'Walk.brainimate.zip'} as FileSystemFileHandle)).toBe(true);
    expect(editor.doc.layers).toEqual(expected.layers);
    expect(editor.doc.assets).toEqual(expected.assets);
    expect(editor.doc.fps).toBe(30);
    expect(editor.doc.name).toBe('Walk');
    // Saving does not overwrite the generic ZIP handle: it offers a canonical project copy.
    vi.mocked(fileSave).mockResolvedValueOnce(null);
    await save();
    expect(vi.mocked(fileSave).mock.calls[0][2]).toBeNull();
    expect(vi.mocked(fileSave).mock.calls[0][1]).toMatchObject({fileName:'Walk.brainimate'});
    expect((await parse(vi.mocked(fileSave).mock.calls[0][0] as Blob)).doc.assets).toEqual(expected.assets);
  });

  it('rejects a non-project ZIP or missing project assets without replacing current edits', async () => {
    edit();
    const before = editor.doc;
    const asset = makeAsset('image','Missing.png','assets/missing.png');
    const broken = {...makeDoc(640,360,24),assets:{[asset.id]:asset}};
    for(const bytes of [zipSync({'photo.txt':strToU8('not a project')}),zipSync({'document.json':strToU8(JSON.stringify(broken))})]){
      expect(await openFile(new File([bytes as Uint8Array<ArrayBuffer>],'Project.zip'))).toBe(false);
      expect(editor.doc).toBe(before);
      expect(get(dirty)).toBe(true);
      expect(get(toasts).at(-1)?.type).toBe('error');
    }
  });

  it('distinguishes a browser download handoff from a completed native save and retains recovery', async () => {
    edit();
    editor.setName('My scene');
    vi.mocked(fileSave).mockResolvedValueOnce(null);
    expect(await save()).toBe(true);
    expect(get(toasts).at(-1)).toMatchObject({type:'info',message:'Download started: My scene.brainimate. Check Downloads or Files to confirm it finished.'});
    expect(autosave.clearAutosave).not.toHaveBeenCalled();
    vi.mocked(fileSave).mockResolvedValueOnce({name:'My scene.brainimate'} as FileSystemFileHandle);
    expect(await save()).toBe(true);
    expect(get(toasts).at(-1)?.message).toBe('Saved My scene.brainimate.');
    expect(autosave.clearAutosave).toHaveBeenCalledOnce();
  });

  it('reports cancelled/failed saves without announcing a successful save or download', async () => {
    edit();
    vi.mocked(fileSave).mockRejectedValueOnce(new DOMException('Cancelled','AbortError'));
    expect(await save()).toBe(false);
    expect(get(toasts).at(-1)?.message).toBe('Save cancelled. Your edits are still here.');
    vi.mocked(fileSave).mockRejectedValueOnce(new Error('Disk full'));
    expect(await save()).toBe(false);
    expect(get(toasts).at(-1)?.message).toContain('Could not save: Disk full');
    expect(get(dirty)).toBe(true);
    expect(autosave.clearAutosave).not.toHaveBeenCalled();
  });

  it('restores an autosave as a document that still needs a save', async () => {
    const doc = makeDoc(640, 480, 24);
    doc.name = 'Lost work';
    expect(await restoreAutosave({ time: Date.now(), name: doc.name, blob: serialize(doc) })).toBe(true);
    expect(editor.doc.name).toBe('Lost work');
    expect(get(dirty)).toBe(true);
  });
});

it('keeps edits made while recent-file permission/read is pending',async()=>{createDocument(320,240,24);let finish!:(f:File)=>void;const handle={queryPermission:async()=> 'granted',getFile:()=>new Promise<File>(r=>finish=r)} as unknown as FileSystemFileHandle;openRecent({name:'Slow',time:1,thumbnail:'',handle});await vi.waitFor(()=>expect(finish).toBeTypeOf('function'));edit();const newer=editor.doc;finish(new File([packDoc(makeDoc(640,360,24)) as Uint8Array<ArrayBuffer>],'Slow.brainimate'));await vi.waitFor(()=>expect(get(toasts).at(-1)?.message).toContain('Newer work was kept'));expect(editor.doc).toBe(newer);});
it('keeps newer work while an older recovery copy is unpacking',async()=>{createDocument(320,240,24);let finish!:(b:ArrayBuffer)=>void;const bytes=packDoc(makeDoc(640,360,24)),pending=restoreAutosave({time:1,name:'Old',blob:{arrayBuffer:()=>new Promise<ArrayBuffer>(r=>finish=r)} as Blob});edit();const newer=editor.doc;finish(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength) as ArrayBuffer);expect(await pending).toBe(false);expect(editor.doc).toBe(newer);});
