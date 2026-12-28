import { applyChange, emptyChange, mergeChanges } from './changes';
import { NoteGoneError } from './notesApi';

const MAX_RETRY_DELAY = 30_000;

/**
 * Autosave engine. Collects edits per note, waits for a pause in typing, then
 * writes them with one request in flight per note at a time.
 *
 * Unconfirmed edits are mirrored to localStorage, so closing the tab or losing
 * the connection mid-save never drops them: they are sent on the next visit.
 * Supabase stays the source of truth and the mirror is erased once it confirms.
 */
export function createSyncQueue({ userId, send, onStatus, onSaved, onGone, delay = 700 }) {
  const prefix = `jotdesk:unsaved:${userId}:`;
  const pending = new Map();
  const inflight = new Map(); // id -> { change, promise }
  const meta = new Map(); // id -> { base, sent }, used to detect edits from another device
  const timers = new Map();
  const attempts = new Map();
  let disposed = false;
  let storageWorks = true;
  let writes = 0;

  const changeFor = (id) => mergeChanges(inflight.get(id)?.change, pending.get(id));

  function persist(id) {
    const change = changeFor(id);
    try {
      if (change) localStorage.setItem(prefix + id, JSON.stringify({ ...change, ...meta.get(id) }));
      else localStorage.removeItem(prefix + id);
      storageWorks = true;
    } catch {
      storageWorks = false; // private mode or full; hasUnprotected() covers this
    }
  }

  function schedule(id, wait) {
    clearTimeout(timers.get(id));
    timers.set(id, setTimeout(() => flush(id), wait));
  }

  function enqueue(id, change, { base = null, now = false } = {}) {
    pending.set(id, mergeChanges(pending.get(id), { ...emptyChange(), ...change }));
    if (!meta.has(id)) meta.set(id, { base, sent: null });
    persist(id);
    onStatus(id, 'saving');
    schedule(id, now ? 0 : delay);
  }

  async function flush(id) {
    clearTimeout(timers.get(id));
    if (disposed) return;
    if (inflight.has(id)) return inflight.get(id).promise.then(() => (pending.has(id) ? flush(id) : undefined));
    const change = pending.get(id);
    if (!change) return;

    pending.delete(id);
    const promise = run(id, change);
    inflight.set(id, { change, promise });
    return promise;
  }

  async function run(id, change) {
    const info = meta.get(id);
    if (info) {
      const { title, content } = change.fields;
      info.sent = { ...info.sent, ...(title !== undefined && { title }), ...(content !== undefined && { content }) };
    }
    await null; // let flush() register this run before it can finish
    persist(id);
    onStatus(id, 'saving');
    try {
      const updatedAt = await send(id, change);
      inflight.delete(id);
      writes += 1;
      attempts.delete(id);
      if (pending.has(id)) {
        if (updatedAt) meta.set(id, { base: updatedAt, sent: null });
        if (!disposed) schedule(id, delay);
      } else {
        meta.delete(id);
      }
      persist(id);
      if (disposed) return;
      onSaved(id, updatedAt, pending.has(id));
      if (!pending.has(id)) onStatus(id, 'saved');
    } catch (error) {
      inflight.delete(id);
      if (error instanceof NoteGoneError) {
        forget(id);
        if (!disposed) onGone(id);
        return;
      }
      pending.set(id, mergeChanges(change, pending.get(id)));
      persist(id);
      if (disposed) return;
      const tries = (attempts.get(id) ?? 0) + 1;
      attempts.set(id, tries);
      onStatus(id, 'error', error);
      schedule(id, Math.min(2000 * 2 ** (tries - 1), MAX_RETRY_DELAY));
    }
  }

  function forget(id) {
    clearTimeout(timers.get(id));
    [pending, meta, attempts, timers].forEach((map) => map.delete(id));
    try {
      localStorage.removeItem(prefix + id);
    } catch {
      /* nothing stored */
    }
  }

  const unsavedIds = () => [...new Set([...pending.keys(), ...inflight.keys()])];
  const flushAll = () => Promise.all(unsavedIds().map(flush));

  /** Edits left over from a previous visit: [{ id, change, base, sent }]. */
  function readStored() {
    const found = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key.startsWith(prefix)) continue;
        try {
          const { base, sent, ...change } = JSON.parse(localStorage.getItem(key));
          found.push({ id: key.slice(prefix.length), change, base, sent });
        } catch {
          /* unreadable entry: leave it alone */
        }
      }
    } catch {
      /* storage unavailable */
    }
    return found;
  }

  return {
    enqueue,
    flush,
    flushAll,
    forget,
    readStored,
    changeFor,
    unsavedIds,
    /** Lets a refresh notice that a save landed while it was loading. */
    writeCount: () => writes,
    noteWrite: () => (writes += 1),
    /** Unsaved edits that localStorage could not protect. */
    hasUnprotected: () => !storageWorks && unsavedIds().length > 0,
    /** Put unconfirmed edits back on top of freshly loaded notes. */
    overlay: (notes) => notes.map((note) => (changeFor(note.id) ? applyChange(note, changeFor(note.id)) : note)),
    dispose() {
      disposed = true;
      timers.forEach(clearTimeout);
    },
  };
}
