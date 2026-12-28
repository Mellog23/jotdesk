import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { applyChange, emptyChange, touchesWriting } from '../lib/changes';
import * as api from '../lib/notesApi';
import { createSyncQueue } from '../lib/syncQueue';
import { LIMITS } from '../utils/helpers';

const REFRESH_GAP = 15_000;

function blankNote(id, fields) {
  const now = new Date().toISOString();
  return {
    id,
    type: 'note',
    title: '',
    content: '',
    content_text: '',
    color: 'none',
    is_favorite: false,
    is_archived: false,
    deleted_at: null,
    created_at: now,
    updated_at: now,
    serverUpdatedAt: null,
    items: [],
    labelIds: [],
    ...fields,
  };
}

/** Did another device change the same writing after this draft was started? */
function isConflict(server, { change, base, sent }) {
  if (!base || server.updated_at === base) return false;
  return ['title', 'content'].some(
    (key) => key in change.fields && server[key] !== change.fields[key] && server[key] !== sent?.[key],
  );
}

export function useNotes(userId, notify) {
  const [notes, setNotes] = useState([]);
  const [labels, setLabels] = useState([]);
  const [load, setLoad] = useState({ status: 'loading', error: null });
  const [saveStates, setSaveStates] = useState({}); // id -> { status, message }

  const notesRef = useRef(notes);
  const queueRef = useRef(null);
  const lastFetch = useRef(0);

  const commit = useCallback((update) => {
    notesRef.current = update(notesRef.current);
    setNotes(notesRef.current);
  }, []);

  const find = (id) => notesRef.current.find((note) => note.id === id);

  /** Load everything, keeping edits that have not been saved yet. */
  const refresh = useCallback(async () => {
    const queue = queueRef.current;
    for (let attempt = 0; attempt < 4; attempt++) {
      const before = queue.writeCount();
      const [serverNotes, serverLabels] = await Promise.all([api.fetchNotes(), api.fetchLabels()]);
      if (queue !== queueRef.current) return null;
      // A save finished while loading, so this copy may be stale. Load again.
      if (queue.writeCount() !== before) continue;
      lastFetch.current = Date.now();
      const known = new Set(serverNotes.map((note) => note.id));
      const unsent = notesRef.current.filter((note) => !known.has(note.id) && queue.changeFor(note.id)?.isNew);
      commit(() => [...unsent, ...queue.overlay(serverNotes)]);
      setLabels(serverLabels);
      return serverNotes;
    }
    return null;
  }, [commit]);

  /** Bring back edits a previous visit could not finish saving. */
  const restoreUnsaved = useCallback(
    (serverNotes) => {
      const queue = queueRef.current;
      let copies = 0;
      for (const entry of queue.readStored()) {
        const { id, change } = entry;
        const server = serverNotes.find((note) => note.id === id);
        if (!server) {
          if (!change.isNew) {
            queue.forget(id); // deleted for good on another device
            continue;
          }
          commit((list) => [applyChange(blankNote(id), change), ...list]);
          queue.enqueue(id, change, { now: true });
        } else if (isConflict(server, entry)) {
          // Keep both versions rather than picking a winner.
          queue.forget(id);
          const draft = applyChange(server, change);
          const fields = {
            type: draft.type,
            color: draft.color,
            title: `${draft.title || 'Untitled'} (recovered copy)`.slice(0, LIMITS.title),
            content: draft.content,
            content_text: draft.content_text,
          };
          const copyId = crypto.randomUUID();
          commit((list) => [blankNote(copyId, fields), ...list]);
          queue.enqueue(copyId, { isNew: true, fields }, { now: true });
          copies += 1;
        } else {
          commit((list) => list.map((note) => (note.id === id ? applyChange(note, change) : note)));
          queue.enqueue(id, change, { base: server.updated_at, now: true });
        }
      }
      if (copies) {
        notify({ message: 'A note was also edited elsewhere. Your unsaved version was kept as a recovered copy.' });
      }
    },
    [commit, notify],
  );

  const start = useCallback(async () => {
    setLoad({ status: 'loading', error: null });
    const queue = queueRef.current;
    try {
      const serverNotes = await refresh();
      if (queue !== queueRef.current) return;
      if (serverNotes) restoreUnsaved(serverNotes);
      setLoad({ status: 'ready', error: null });
    } catch (error) {
      if (queue !== queueRef.current) return;
      console.error('Loading notes failed', error);
      setLoad({ status: 'error', error: api.describeError(error) });
    }
  }, [refresh, restoreUnsaved]);

  useEffect(() => {
    const queue = createSyncQueue({
      userId,
      send: api.sendChange,
      onStatus: (id, status, error) => {
        if (error) console.error('Saving failed', error);
        const message = error ? api.describeError(error) : null;
        setSaveStates((states) =>
          states[id]?.status === status && states[id]?.message === message
            ? states
            : { ...states, [id]: { status, message } },
        );
      },
      onSaved: (id, updatedAt, hasNewerEdits) => {
        if (!updatedAt) return;
        commit((list) =>
          list.map((note) =>
            note.id === id
              ? { ...note, serverUpdatedAt: updatedAt, updated_at: hasNewerEdits ? note.updated_at : updatedAt }
              : note,
          ),
        );
      },
      onGone: (id) => {
        commit((list) => list.filter((note) => note.id !== id));
        notify({ message: 'That note was permanently deleted on another device.' });
      },
    });
    queueRef.current = queue;
    commit(() => []);
    start();

    const onVisibility = () => {
      if (document.hidden) queue.flushAll();
      else if (Date.now() - lastFetch.current > REFRESH_GAP) refresh().catch(() => {});
    };
    const onOnline = () => {
      queue.flushAll();
      refresh().catch(() => {});
    };
    const onBeforeUnload = (event) => {
      queue.flushAll();
      if (queue.hasUnprotected()) event.preventDefault();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', onVisibility);
    window.addEventListener('online', onOnline);
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', onVisibility);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('beforeunload', onBeforeUnload);
      queue.dispose();
      queueRef.current = null;
    };
  }, [userId, commit, notify, refresh, start]);

  const actions = useMemo(() => {
    /** Every edit goes through here: update the screen now, save shortly after. */
    const edit = (id, partial, options) => {
      const note = find(id);
      if (!note) return;
      const change = { ...emptyChange(), ...partial };
      const changed = applyChange(note, change);
      if (touchesWriting(change)) changed.updated_at = new Date().toISOString();
      commit((list) => list.map((entry) => (entry.id === id ? changed : entry)));
      queueRef.current.enqueue(id, change, { base: note.serverUpdatedAt, ...options });
    };
    const editItems = (id, upserts, remove = []) =>
      edit(id, { items: { upsert: Object.fromEntries(upserts.map((item) => [item.id, item])), remove } });

    return {
      retryLoad: start,

      createNote(type, extra = {}) {
        const id = crypto.randomUUID();
        const { labelId, ...rest } = extra;
        const fields = { type, ...rest };
        const labelIds = labelId ? [labelId] : [];
        commit((list) => [blankNote(id, { ...fields, labelIds }), ...list]);
        queueRef.current.enqueue(id, { isNew: true, fields, labels: { add: labelIds, remove: [] } }, { now: true });
        return id;
      },

      setTitle: (id, title) => edit(id, { fields: { title: title.slice(0, LIMITS.title) } }),
      setContent: (id, content, content_text) => edit(id, { fields: { content, content_text } }),
      setColor: (id, color) => edit(id, { fields: { color } }, { now: true }),
      toggleFavorite: (id) => edit(id, { fields: { is_favorite: !find(id)?.is_favorite } }, { now: true }),

      archive(id) {
        edit(id, { fields: { is_archived: true } }, { now: true });
        notify({
          message: 'Moved to Archive',
          action: { label: 'Undo', run: () => edit(id, { fields: { is_archived: false } }, { now: true }) },
        });
      },
      unarchive(id) {
        edit(id, { fields: { is_archived: false } }, { now: true });
        notify({ message: 'Moved back to All notes' });
      },
      trash(id) {
        edit(id, { fields: { deleted_at: new Date().toISOString() } }, { now: true });
        notify({
          message: 'Moved to Trash',
          action: { label: 'Undo', run: () => edit(id, { fields: { deleted_at: null } }, { now: true }) },
        });
      },
      restore(id) {
        edit(id, { fields: { deleted_at: null } }, { now: true });
        notify({ message: find(id)?.is_archived ? 'Restored to Archive' : 'Restored to All notes' });
      },

      async deleteForever(ids) {
        const queue = queueRef.current;
        try {
          // Let a save in progress finish first so it can't recreate the note.
          await Promise.all(ids.map((id) => queue.flush(id)));
          await api.deleteNotes(ids);
          queue.noteWrite();
          ids.forEach(queue.forget);
          commit((list) => list.filter((note) => !ids.includes(note.id)));
          notify({ message: ids.length === 1 ? 'Deleted permanently' : `${ids.length} notes deleted permanently` });
        } catch (error) {
          notify({ message: `Couldn't delete. ${api.describeError(error)}`, tone: 'error' });
        }
      },

      addItem(id, text) {
        const clean = text.trim().slice(0, LIMITS.item);
        const note = find(id);
        if (!clean || !note) return;
        const position = (note.items.at(-1)?.position ?? 0) + 1;
        editItems(id, [{ id: crypto.randomUUID(), text: clean, note: '', completed: false, position }]);
      },
      updateItem(id, itemId, patch) {
        const item = find(id)?.items.find((entry) => entry.id === itemId);
        if (item) editItems(id, [{ ...item, ...patch }]);
      },
      removeItems: (id, itemIds) => editItems(id, [], itemIds),

      toggleLabel(id, labelId) {
        const has = find(id)?.labelIds.includes(labelId);
        edit(id, { labels: { add: has ? [] : [labelId], remove: has ? [labelId] : [] } }, { now: true });
      },

      /** These throw a readable Error so the form that called them can show it. */
      async createLabel(name) {
        const clean = name.trim().slice(0, LIMITS.label);
        if (!clean) throw new Error('Type a name first.');
        try {
          const label = await api.insertLabel(clean);
          queueRef.current?.noteWrite();
          setLabels((list) => [...list, label].sort((a, b) => a.name.localeCompare(b.name)));
          return label;
        } catch (error) {
          throw new Error(api.describeError(error));
        }
      },
      async renameLabel(labelId, name) {
        const clean = name.trim().slice(0, LIMITS.label);
        if (!clean) throw new Error('A label needs a name.');
        try {
          const label = await api.renameLabel(labelId, clean);
          queueRef.current?.noteWrite();
          setLabels((list) =>
            list.map((entry) => (entry.id === labelId ? label : entry)).sort((a, b) => a.name.localeCompare(b.name)),
          );
        } catch (error) {
          throw new Error(api.describeError(error));
        }
      },
      async deleteLabel(labelId) {
        try {
          await queueRef.current.flushAll();
          await api.removeLabel(labelId);
          queueRef.current?.noteWrite();
          setLabels((list) => list.filter((entry) => entry.id !== labelId));
          commit((list) =>
            list.map((note) =>
              note.labelIds.includes(labelId)
                ? { ...note, labelIds: note.labelIds.filter((entry) => entry !== labelId) }
                : note,
            ),
          );
        } catch (error) {
          throw new Error(api.describeError(error));
        }
      },

      retrySave: () => queueRef.current?.flushAll(),
      /** Try to save everything; resolves to true when nothing is left unsaved. */
      async saveAll() {
        const queue = queueRef.current;
        await queue.flushAll();
        return queue.unsavedIds().length === 0;
      },
    };
  }, [commit, notify, start]);

  return { notes, labels, load, saveStates, actions };
}
