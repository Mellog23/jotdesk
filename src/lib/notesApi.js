import { supabase } from './supabase';
import { sortItems } from './changes';

const NOTE_COLUMNS =
  'id, type, title, content, content_text, color, is_favorite, is_archived, deleted_at, created_at, updated_at';
const PAGE_SIZE = 200;

/** The note was permanently deleted somewhere else. */
export class NoteGoneError extends Error {}

function unwrap({ data, error, status }) {
  if (error) {
    const wrapped = new Error(error.message || 'Supabase request failed');
    wrapped.code = error.code;
    wrapped.status = status;
    throw wrapped;
  }
  return data;
}

function toNote({ todo_items, note_labels, ...row }) {
  return {
    ...row,
    items: sortItems(todo_items),
    labelIds: note_labels.map((entry) => entry.label_id),
    serverUpdatedAt: row.updated_at,
  };
}

/** Load every note with its items and labels, a page at a time. */
export async function fetchNotes() {
  const notes = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const page = unwrap(
      await supabase
        .from('notes')
        .select(`${NOTE_COLUMNS}, todo_items(id, text, note, completed, position), note_labels(label_id)`)
        .order('created_at', { ascending: false })
        .order('id')
        .range(from, from + PAGE_SIZE - 1),
    );
    notes.push(...page.map(toNote));
    if (page.length < PAGE_SIZE) return notes;
  }
}

/** Write one note's pending change. Safe to repeat. Returns the server's updated_at. */
export async function sendChange(id, change) {
  const { fields, items, labels } = change;
  let updatedAt = null;

  try {
    if (change.isNew) {
      const row = unwrap(
        await supabase.from('notes').upsert({ id, ...fields }).select('updated_at').single(),
      );
      updatedAt = row.updated_at;
    } else if (Object.keys(fields).length) {
      const row = unwrap(
        await supabase.from('notes').update(fields).eq('id', id).select('updated_at').maybeSingle(),
      );
      if (!row) throw new NoteGoneError();
      updatedAt = row.updated_at;
    }

    const upserts = Object.values(items.upsert);
    if (items.remove.length) {
      unwrap(await supabase.from('todo_items').delete().in('id', items.remove));
    }
    if (upserts.length) {
      unwrap(await supabase.from('todo_items').upsert(upserts.map((item) => ({ ...item, note_id: id }))));
    }
    if (labels.remove.length) {
      unwrap(await supabase.from('note_labels').delete().eq('note_id', id).in('label_id', labels.remove));
    }
    if (labels.add.length) {
      unwrap(
        await supabase
          .from('note_labels')
          .upsert(labels.add.map((label_id) => ({ note_id: id, label_id })), { ignoreDuplicates: true }),
      );
    }
    if (upserts.length || items.remove.length) {
      const row = unwrap(await supabase.from('notes').select('updated_at').eq('id', id).maybeSingle());
      if (!row) throw new NoteGoneError();
      updatedAt = row.updated_at;
    }
    return updatedAt;
  } catch (error) {
    // An item can't be attached to a note that no longer exists.
    if (error.code === '23503' && !labels.add.length) throw new NoteGoneError();
    throw error;
  }
}

export async function deleteNotes(ids) {
  for (let i = 0; i < ids.length; i += 100) {
    unwrap(await supabase.from('notes').delete().in('id', ids.slice(i, i + 100)));
  }
}

export const fetchLabels = async () =>
  unwrap(await supabase.from('labels').select('id, name').order('name'));

export const insertLabel = async (name) =>
  unwrap(await supabase.from('labels').insert({ name }).select('id, name').single());

export const renameLabel = async (id, name) =>
  unwrap(await supabase.from('labels').update({ name }).eq('id', id).select('id, name').single());

export const removeLabel = async (id) => unwrap(await supabase.from('labels').delete().eq('id', id));

/** Turn a Supabase or network failure into something a person can act on. */
export function describeError(error) {
  if (!navigator.onLine) return 'You appear to be offline.';
  if (error.code === 'PGRST205' || error.code === '42P01') {
    return 'The database tables are missing. Run supabase/schema.sql in the Supabase SQL Editor.';
  }
  if (error.code === '42501') return 'Supabase refused access. Sign out and back in, then try again.';
  if (error.code === '23505') return 'That name is already in use.';
  if (error.code === '23514') return 'That text is longer than the app can store.';
  if (/fetch|network|load failed/i.test(error.message)) return "Can't reach Supabase right now.";
  return error.message;
}
