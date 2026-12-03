import { getMany, update } from 'idb-keyval';
import { get as read, writable } from 'svelte/store';
import { newId } from '$lib/core/ids';
import { docVersion, editor } from '$lib/editor/editor';
import { addToast, dirty } from '$lib/stores/app';
import { preferences } from '$lib/stores/preferences';
import { db } from './db';
import { serialize,serializeAsync } from './project';
import type { Doc } from '$lib/core/types';

// a copy of the document kept in the browser in case the tab goes away before a save
export interface Snapshot {
  time: number;
  name: string;
  blob: Blob;
  id?: string;
  session?: string;
  revision?: number;
}

const SLOTS = 5;
const RECOVERY_KEY = 'recovery-v2';
const LEGACY_KEYS = Array.from({ length: SLOTS }, (_, i) => `autosave-${i}`);

// each tab/document owns a revision range; wall-clock timestamps never decide what a save removes
interface RecoverySession { id: string; saved: number; restored?: Snapshot }
export interface RecoveryPoint { session: RecoverySession; revision: number; requested?:number }
let session: RecoverySession = { id: newId(24), saved: -1 };
export const autosaveOffer = writable<Snapshot | null>(null);
export interface RecoveryStatus { state:'idle'|'pending'|'saving'|'ready'|'error'|'disabled'|'unavailable'; message:string; revision?:number; time?:number }
export const recoveryStatus = writable<RecoveryStatus>({state:'idle',message:'No browser checkpoint for this document yet.'});
let timer: ReturnType<typeof setTimeout> | null = null;
let warned = false;
let queued=false,lastAttempt=-Infinity;

export function beginRecoverySession(restored?: Snapshot) {
  if (timer) clearTimeout(timer);
  timer = null;
  session = { id: newId(24), saved: -1, restored };
  lastAttempt=-Infinity;
  recoveryStatus.set({state:'idle',message:'No browser checkpoint for this document yet.'});
}

export function recoveryPoint(): RecoveryPoint {
  return { session, revision: read(docVersion),requested:Date.now() };
}

function valid(value: unknown): value is Snapshot {
  const snap = value as Snapshot | null;
  return !!snap && typeof snap.time === 'number' && snap.blob instanceof Blob;
}

// legacy records are read only until the first atomic v2 write; old saved-at applies only to them
async function recoveryList(): Promise<Snapshot[]> {
  const store = db();
  if (!store) return [];
  const [current, saved, ...legacy] = await getMany<unknown>([RECOVERY_KEY, 'saved-at', ...LEGACY_KEYS], store);
  if (Array.isArray(current)) return current.filter(valid);
  return legacy.filter(valid).filter((snap) => snap.time > (typeof saved === 'number' ? saved : 0))
    .sort((a, b) => b.time - a.time).map((snap, i) => ({ ...snap, id: `legacy:${snap.time}:${i}` }));
}

// update() serializes the whole read/modify/write in one IDB transaction, including between tabs
async function changeRecovery(change: (list: Snapshot[]) => Snapshot[]) {
  const store = db();
  if (!store) return;
  const legacy = await recoveryList();
  await update<Snapshot[]>(RECOVERY_KEY, (current) => change(Array.isArray(current) ? current.filter(valid) : legacy), store);
}

function status(point:RecoveryPoint,state:RecoveryStatus['state'],message:string,time?:number){
  if(point.session!==session)return;
  const previous=read(recoveryStatus);if((previous.revision??-1)>point.revision)return;
  recoveryStatus.set({state,message,revision:point.revision,...(time?{time}:{})});
}
async function storeSnapshot(doc:Doc,point:RecoveryPoint,blob:Blob):Promise<Snapshot|null>{
  if(!db()){status(point,'unavailable','Browser recovery is unavailable. Download a project copy.');return null;}
  status(point,'saving','Writing a browser copy of committed edits…');
  if(point.session===session)lastAttempt=Date.now();
  const snap: Snapshot = { time: point.requested??Date.now(), name: doc.name, blob,
    id: `${point.session.id}:${point.revision}`, session: point.session.id, revision: point.revision };
  let stored=false;
  try { await changeRecovery((list) => {
    // an earlier snapshot request may reach IDB after its save has already completed
    if (point.revision <= point.session.saved || list.some((old) => old.session === snap.session && (old.revision ?? -1) > point.revision)) return list;
    stored=true;
    return boundedRecovery([snap, ...list.filter((old) => old.id !== snap.id)]);
  }); } catch(error){status(point,'error','Browser copy failed. Download your project to keep a copy.');throw error;}
  warned = false;
  if(stored){
    if(point.session===session&&read(docVersion)===point.revision)status(point,'ready','Browser copy contains the current committed edits.',snap.time);
    else status(point,'pending','An older browser copy exists; newer committed edits are still pending.',snap.time);
  }
  return stored?snap:null;
}
export async function takeSnapshot(force=false): Promise<Snapshot | null> {
  if(!force&&!read(dirty))return null;
  const point=recoveryPoint(),doc=editor.doc;
  try{return await storeSnapshot(doc,point,serialize(doc));}
  catch(error){status(point,'error','Browser copy failed. Download your project to keep a copy.');throw error;}
}
// Begin storage without awaiting before a native save picker: preserve the original tap gesture.
// Use the already-packed payload, even when a browser download will immediately mark edits clean.
export function checkpointBeforeSave(doc:Doc,point:RecoveryPoint,blob:Blob):Promise<Snapshot|null>{
  if(!read(preferences).general.autosave){status(point,'disabled','Automatic browser recovery is off. Keep a downloaded project copy.');return Promise.resolve(null);}
  return storeSnapshot(doc,point,blob).catch(()=>{recoveryFailed();return null;});
}
export function checkpointCommitted():Promise<Snapshot|null>{
  if(!read(preferences).general.autosave){status(recoveryPoint(),'disabled','Automatic browser recovery is off. Previews are transient; download your project.');return Promise.resolve(null);}
  const point=recoveryPoint(),doc=editor.doc;return queueCommitted(doc,point).catch(()=>{recoveryFailed();return null;});
}
export function boundedRecovery(list:Snapshot[],budget=96*1024*1024):Snapshot[]{
 const sorted=[...list].sort((a,b)=>b.time-a.time),latest:Snapshot[]=[],older:Snapshot[]=[],sessions=new Set<string>();
 for(const snap of sorted){const key=snap.session??snap.id??`legacy:${snap.time}`;if(sessions.has(key))older.push(snap);else{sessions.add(key);latest.push(snap);}}
 const protectedCopies=latest.slice(0,SLOTS);let bytes=protectedCopies.reduce((n,s)=>n+s.blob.size,0);if(bytes>budget)throw new Error('Browser recovery budget is full. Existing copies are retained; download your project.');
 for(const snap of older)if(protectedCopies.length<SLOTS&&bytes+snap.blob.size<=budget){protectedCopies.push(snap);bytes+=snap.blob.size;}return protectedCopies.sort((a,b)=>b.time-a.time);
}
interface QueuedCheckpoint {doc:Doc;point:RecoveryPoint;resolve:((s:Snapshot|null)=>void)[];reject:((e:unknown)=>void)[]}
const committedQueues=new Map<string,{active:boolean;next:QueuedCheckpoint|null}>();
function queueCommitted(doc:Doc,point:RecoveryPoint):Promise<Snapshot|null>{
 let queue=committedQueues.get(point.session.id);if(!queue){queue={active:false,next:null};committedQueues.set(point.session.id,queue);}const q=queue;
 const promise=new Promise<Snapshot|null>((resolve,reject)=>{if(q.next){q.next.doc=doc;q.next.point=point;q.next.resolve.push(resolve);q.next.reject.push(reject);}else q.next={doc,point,resolve:[resolve],reject:[reject]};});
 if(!q.active){q.active=true;queueMicrotask(()=>{void(async()=>{while(q.next){const next=q.next;q.next=null;try{const blob=await serializeAsync(next.doc),snap=await storeSnapshot(next.doc,next.point,blob);next.resolve.forEach(r=>r(snap));}catch(error){status(next.point,'error','Browser copy failed. Download your project to keep a copy.');next.reject.forEach(r=>r(error));}}q.active=false;committedQueues.delete(point.session.id);})();});}
 return promise;
}

function recoveryFailed() {
  if (warned) return;
  warned = true;
  addToast('Browser recovery could not be saved. Download your project to keep a copy.', 'warning', 8000);
}

// the delay and the switch come from the preferences, in seconds
function schedule() {
  if(queued)return;queued=true;
  // docVersion changes inside commit before dirty=true; inspect only after that commit finishes.
  queueMicrotask(()=>{
    queued=false;if(!read(dirty))return;
    const point=recoveryPoint(),g=read(preferences).general;
    if(!g.autosave){status(point,'disabled','Automatic browser recovery is off. Download your project.');return;}
    status(point,'pending','New committed edits are waiting for a browser copy.');
    if(timer)return;
    // Leading checkpoint, then bounded periodic writes; continuous edits cannot defer it forever.
    timer=setTimeout(()=>{timer=null;if(!read(preferences).general.autosave)return;const s=read(recoveryStatus);if(s.state==='ready'&&s.revision===read(docVersion))return;lastAttempt=Date.now();void checkpointCommitted().catch(recoveryFailed);},Math.max(0,Math.max(1,g.autosaveDelay)*1000-(Date.now()-lastAttempt)));
  });
}

// Checkpoint the first edit, then periodically while edits continue. Read the document
// only after a commit has finished; pending writes never postpone recovery indefinitely.
export function installAutosave(): () => void {
  let first = true;
  const off = docVersion.subscribe(() => {
    if (first) {
      first = false;
      return;
    }
    schedule();
  });
  // a tab that goes to the background or closes writes what is still waiting right away
  const flush = () => {
    if(!read(preferences).general.autosave||!read(dirty))return;
    if(timer)clearTimeout(timer);
    timer = null;
    void takeSnapshot().catch(recoveryFailed);
  };
  const onhide=()=>{if(document.visibilityState==='hidden')flush();};
  document.addEventListener('visibilitychange', onhide);
  if(typeof window!=='undefined')window.addEventListener('pagehide',flush);
  return () => {
    off();
    document.removeEventListener('visibilitychange', onhide);
    if(typeof window!=='undefined')window.removeEventListener('pagehide',flush);
    if (timer) clearTimeout(timer);
    timer = null;
  };
}

// only the revision actually saved is obsolete; a newer edit, another document or tab survives
export async function clearAutosave(point = recoveryPoint()) {
  point.session.saved = Math.max(point.session.saved, point.revision);
  if (point.session === session && read(docVersion) <= point.revision) {
    if (timer) clearTimeout(timer);
    timer = null;
    autosaveOffer.set(null);
    status(point,'idle','Current revision was written to a file; its browser recovery copy was retired.');
  }
  const restored = point.session.restored;
  await changeRecovery((list) => list.filter((snap) => {
    if (snap.session === point.session.id && (snap.revision ?? Infinity) <= point.revision) return false;
    if (restored && !restored.session && !snap.session && snap.time <= restored.time) return false;
    if (restored?.session && snap.session === restored.session && (snap.revision ?? Infinity) <= (restored.revision ?? -1)) return false;
    return !restored?.id || snap.id !== restored.id;
  })).catch(recoveryFailed);
}

export async function findAutosave(): Promise<Snapshot | null> {
  return (await recoveryList())[0] ?? null;
}
export async function listRecovery():Promise<Snapshot[]>{return recoveryList();}
