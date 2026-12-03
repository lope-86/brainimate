import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getMany, update } from 'idb-keyval';
import { get } from 'svelte/store';
import { editor } from '$lib/editor/editor';
import { dirty, toasts } from '$lib/stores/app';
import { beginRecoverySession, checkpointBeforeSave, checkpointCommitted, boundedRecovery, clearAutosave, findAutosave, installAutosave, recoveryPoint, recoveryStatus, takeSnapshot } from './autosave';
import { serialize,parse } from './project';
import { setGroup } from '$lib/stores/preferences';

const memory = vi.hoisted(() => new Map<string, unknown>());
vi.mock('./db', () => ({ db: () => ({}) }));
vi.mock('idb-keyval', () => ({
  getMany: vi.fn(async (keys: string[]) => keys.map((k) => memory.get(k))),
  // the real update() holds an IDB read/write transaction over this synchronous callback
  update: vi.fn(async (key: string, change: (old: unknown) => unknown) => {
    memory.set(key, change(memory.get(key)));
  })
}));

function edit() { editor.commit('Edit background', (d) => { d.bg = d.bg === '#fff' ? '#000' : '#fff'; }); }

beforeEach(() => {
  memory.clear();
  vi.mocked(getMany).mockReset().mockImplementation(async (keys) => keys.map((key) => memory.get(String(key))));
  editor.newDoc(320, 240, 12);
  beginRecoverySession();
  setGroup('general',{autosave:true,autosaveDelay:2});
});

afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('revision-scoped recovery', () => {
  it('coalesces a burst of committed requests and persists the newest native edits',async()=>{edit();const a=checkpointCommitted();edit();const b=checkpointCommitted();editor.commit('Keep newest',d=>{d.name='Newest episode';});const c=checkpointCommitted();await Promise.all([a,b,c]);const saved=await findAutosave();expect((await parse(saved!.blob)).doc.name).toBe('Newest episode');expect(get(recoveryStatus).state).toBe('ready');});
  it('bounds recovery bytes without evicting another session latest copy to keep old versions',()=>{const snap=(id:string,session:string,time:number,size:number)=>({id,session,time,name:id,blob:new Blob([new Uint8Array(size)])});const current=snap('a2','a',3,10),older=snap('a1','a',1,10),other=snap('b1','b',2,10);expect(boundedRecovery([current,older,other],21).map(s=>s.id)).toEqual(['a2','b1']);expect(()=>boundedRecovery([current,other],19)).toThrow(/retained/);expect(older.blob.size).toBe(10);});
  it('keeps a download checkpoint even if the document becomes clean before the delayed autosave',async()=>{
    edit();const doc=editor.doc,point=recoveryPoint(),work=checkpointBeforeSave(doc,point,serialize(doc));dirty.set(false);
    await work;const saved=await findAutosave();expect(saved).not.toBeNull();expect((await parse(saved!.blob)).doc).toEqual(doc);expect(get(recoveryStatus).state).toBe('ready');
  });
  it('takes a leading checkpoint after dirty is set and does not postpone every continuous edit',async()=>{
    vi.useFakeTimers();const document=new EventTarget();Object.defineProperty(document,'visibilityState',{value:'visible'});vi.stubGlobal('document',document);
    const stop=installAutosave();edit();await vi.advanceTimersByTimeAsync(1);const first=(await findAutosave())!;expect(first).not.toBeNull();
    for(let i=0;i<10;i++){edit();await vi.advanceTimersByTimeAsync(250);}
    expect((await findAutosave())!.revision).toBeGreaterThan(first.revision!);expect(get(recoveryStatus).state).toBe('pending');stop();
  });
  it('honors automatic-recovery opt-out for save checkpoints while allowing an explicit manual copy',async()=>{
    setGroup('general',{autosave:false});edit();expect(await checkpointBeforeSave(editor.doc,recoveryPoint(),serialize(editor.doc))).toBeNull();expect(get(recoveryStatus).state).toBe('disabled');expect(await findAutosave()).toBeNull();
    dirty.set(false);expect(await takeSnapshot(true)).not.toBeNull();expect(get(recoveryStatus).state).toBe('ready');
  });
  it('keeps the newer document first when an older session reaches storage late',async()=>{
    vi.spyOn(Date,'now').mockReturnValue(1795900000100);edit();
    let resume!:(v:unknown[])=>void;
    vi.mocked(getMany).mockImplementationOnce(()=>new Promise(r=>resume=r));
    const older=takeSnapshot();
    beginRecoverySession();vi.mocked(Date.now).mockReturnValue(1795900000200);edit();const newer=await takeSnapshot();
    resume([]);await older;expect((await findAutosave())?.id).toBe(newer?.id);
  });
  it('keeps a newer edit when save cleanup and snapshot overlap in the same millisecond', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(1795900000000);
    edit();
    const saved = recoveryPoint();
    await takeSnapshot();
    const cleanup = clearAutosave(saved);
    edit();
    const newer = await takeSnapshot();
    await cleanup;
    expect((await findAutosave())?.id).toBe(newer?.id);
    expect(get(dirty)).toBe(true);
    vi.restoreAllMocks();
  });

  it('does not resurrect an older snapshot request that reaches storage after its save', async () => {
    edit();
    const point = recoveryPoint();
    let resume!: (value: unknown[]) => void;
    vi.mocked(getMany).mockImplementationOnce(() => new Promise((resolve) => { resume = resolve; }));
    const older = takeSnapshot();
    await clearAutosave(point);
    resume([]);
    await older;
    expect(await findAutosave()).toBeNull();
  });

  it('does not replace a newer snapshot with a delayed older request', async () => {
    edit();
    let resume!: (value: unknown[]) => void;
    vi.mocked(getMany).mockImplementationOnce(() => new Promise((resolve) => { resume = resolve; }));
    const older = takeSnapshot();
    edit();
    const newer = await takeSnapshot();
    resume([]);
    await older;
    expect((await findAutosave())?.id).toBe(newer?.id);
  });

  it('keeps another document or tab session when an earlier save finishes', async () => {
    edit();
    const old = recoveryPoint();
    await takeSnapshot();
    beginRecoverySession();
    edit();
    const another = await takeSnapshot();
    await clearAutosave(old);
    expect((await findAutosave())?.id).toBe(another?.id);
  });

  it('retires the restored revision after saving, preserving later unsaved revisions', async () => {
    edit();
    const restored = (await takeSnapshot())!;
    beginRecoverySession(restored);
    await clearAutosave();
    expect(await findAutosave()).toBeNull();
    edit();
    expect(await takeSnapshot()).not.toBeNull();
    expect(await findAutosave()).not.toBeNull();
  });

  it('migrates legacy recovery once and does not bring it back after a save', async () => {
    const snap = { time: 20, name: 'Legacy', blob: new Blob(['legacy']) };
    memory.set('saved-at', 10);
    memory.set('autosave-0', { ...snap, time: 15, name: 'Older' });
    memory.set('autosave-4', snap);
    const recovered = (await findAutosave())!;
    expect(recovered.name).toBe('Legacy');
    beginRecoverySession(recovered);
    await clearAutosave();
    expect(await findAutosave()).toBeNull();
  });
  it('warns when browser storage fails instead of silently promising recovery', async () => {
    vi.useFakeTimers();
    const document = new EventTarget();
    Object.defineProperty(document, 'visibilityState', { value: 'visible' });
    vi.stubGlobal('document', document);
    toasts.set([]);
    vi.mocked(update).mockRejectedValueOnce(new Error('Quota exceeded'));
    const stop = installAutosave();
    edit();
    await vi.advanceTimersByTimeAsync(2500);
    expect(get(toasts).some((t) => t.type === 'warning' && t.message.includes('Download your project'))).toBe(true);
    stop();
  });

});
