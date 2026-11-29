import { getMany, update } from 'idb-keyval';
import { get as read, writable } from 'svelte/store';
import { newId } from '$lib/core/ids';
import { docVersion, editor } from '$lib/editor/editor';
import { addToast, dirty } from '$lib/stores/app';
import { preferences } from '$lib/stores/preferences';
import { db } from './db';
import { serialize } from './project';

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
export interface RecoveryPoint { session: RecoverySession; revision: number }
let session: RecoverySession = { id: newId(24), saved: -1 };
export const autosaveOffer = writable<Snapshot | null>(null);
let timer: ReturnType<typeof setTimeout> | null = null;
let warned = false;

export function beginRecoverySession(restored?: Snapshot) {
  if (timer) clearTimeout(timer);
  timer = null;
  session = { id: newId(24), saved: -1, restored };
}

export function recoveryPoint(): RecoveryPoint {
  return { session, revision: read(docVersion) };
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

export async function takeSnapshot(): Promise<Snapshot | null> {
  if (!db() || !read(dirty)) return null;
  const point = recoveryPoint();
  const doc = editor.doc;
  const snap: Snapshot = { time: Date.now(), name: doc.name, blob: serialize(doc),
    id: `${point.session.id}:${point.revision}`, session: point.session.id, revision: point.revision };
  await changeRecovery((list) => {
    // an earlier snapshot request may reach IDB after its save has already completed
    if (point.revision <= point.session.saved || list.some((old) => old.session === snap.session && (old.revision ?? -1) > point.revision)) return list;
    return [snap, ...list.filter((old) => old.id !== snap.id)].slice(0, SLOTS);
  });
  warned = false;
  return snap;
}

function recoveryFailed() {
  if (warned) return;
  warned = true;
  addToast('Browser recovery could not be saved. Download your project to keep a copy.', 'warning', 8000);
}

// the delay and the switch come from the preferences, in seconds
function schedule() {
  if (timer) clearTimeout(timer);
  const g = read(preferences).general;
  if (!g.autosave) return;
  timer = setTimeout(
    () => {
      timer = null;
      void takeSnapshot().catch(recoveryFailed);
    },
    Math.max(1, g.autosaveDelay) * 1000
  );
}

// a snapshot comes 2 s after the last change. the document is read once the edit is done, never
// from inside a commit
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
  const onhide = () => {
    if (document.visibilityState !== 'hidden' || !timer) return;
    clearTimeout(timer);
    timer = null;
    void takeSnapshot().catch(recoveryFailed);
  };
  document.addEventListener('visibilitychange', onhide);
  return () => {
    off();
    document.removeEventListener('visibilitychange', onhide);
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
