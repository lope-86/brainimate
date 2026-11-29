import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fileSave } from 'browser-fs-access';
import { get } from 'svelte/store';
import { editor, makeDoc } from '$lib/editor/editor';
import { makePathItem } from '$lib/core/items';
import { rectPath } from '$lib/core/shapes';
import { defaultStyle } from '$lib/core/style';
import { dialog, dirty, toasts } from '$lib/stores/app';
import { closeDocument, confirmDiscard, createDocument, isProjectFile, openFile, restoreAutosave, save, saveAs } from './files';
import { parse, serialize } from './project';
import * as autosave from './autosave';

vi.mock('browser-fs-access', () => ({ fileOpen: vi.fn(), fileSave: vi.fn() }));

function pendingSave() {
  let finish!: (handle: FileSystemFileHandle | null) => void;
  vi.mocked(fileSave).mockImplementationOnce(() => new Promise((resolve) => (finish = resolve)));
  const result = save();
  return { result, finish };
}

function edit() {
  editor.insertItem(editor.activeLayer()!.id, makePathItem('Rect', rectPath(0, 0, 10, 10), defaultStyle()));
}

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
    expect(get(toasts).at(-1)?.message).toBe('Saved First scene');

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

  it('tells project files by their extension', () => {
    expect(isProjectFile({ name: 'walk.BRAINIMATE' })).toBe(true);
    expect(isProjectFile({ name: 'walk.json' })).toBe(false);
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

  it('restores an autosave as a document that still needs a save', async () => {
    const doc = makeDoc(640, 480, 24);
    doc.name = 'Lost work';
    expect(await restoreAutosave({ time: Date.now(), name: doc.name, blob: serialize(doc) })).toBe(true);
    expect(editor.doc.name).toBe('Lost work');
    expect(get(dirty)).toBe(true);
  });
});
