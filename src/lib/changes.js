/**
 * A "change" is the set of edits to one note that Supabase has not confirmed yet.
 *
 * {
 *   isNew:  boolean            the note row does not exist on the server yet
 *   fields: { title, ... }     note columns to write
 *   items:  { upsert: {id: item}, remove: [id] }
 *   labels: { add: [id], remove: [id] }
 * }
 */
export function emptyChange() {
  return { isNew: false, fields: {}, items: { upsert: {}, remove: [] }, labels: { add: [], remove: [] } };
}

const without = (list, other) => list.filter((id) => !other.includes(id));

/** Combine two changes to the same note; `newer` wins wherever they overlap. */
export function mergeChanges(older, newer) {
  if (!older) return newer;
  if (!newer) return older;
  const upsert = { ...older.items.upsert, ...newer.items.upsert };
  newer.items.remove.forEach((id) => delete upsert[id]);
  return {
    isNew: older.isNew || newer.isNew,
    fields: { ...older.fields, ...newer.fields },
    items: {
      upsert,
      remove: [
        ...new Set([...without(older.items.remove, Object.keys(newer.items.upsert)), ...newer.items.remove]),
      ],
    },
    labels: {
      add: [...new Set([...without(older.labels.add, newer.labels.remove), ...newer.labels.add])],
      remove: [...new Set([...without(older.labels.remove, newer.labels.add), ...newer.labels.remove])],
    },
  };
}

export const sortItems = (items) => [...items].sort((a, b) => a.position - b.position);

/** Apply a change to a note, returning a new note. */
export function applyChange(note, change) {
  const items = new Map(note.items.map((item) => [item.id, item]));
  change.items.remove.forEach((id) => items.delete(id));
  Object.values(change.items.upsert).forEach((item) => items.set(item.id, item));
  const labelIds = without(note.labelIds, change.labels.remove);
  return {
    ...note,
    ...change.fields,
    items: sortItems([...items.values()]),
    labelIds: [...new Set([...labelIds, ...change.labels.add])],
  };
}

/** True when a change touches what the user wrote, not just how it is filed. */
export function touchesWriting(change) {
  return (
    'title' in change.fields ||
    'content' in change.fields ||
    Object.keys(change.items.upsert).length > 0 ||
    change.items.remove.length > 0
  );
}
