export const COLORS = [
  { id: 'none', name: 'No color' },
  { id: 'sky', name: 'Sky' },
  { id: 'mint', name: 'Mint' },
  { id: 'sand', name: 'Sand' },
  { id: 'coral', name: 'Coral' },
  { id: 'pink', name: 'Pink' },
  { id: 'lavender', name: 'Lavender' },
];

export const LIMITS = { title: 200, item: 500, itemNote: 2_000, label: 30, content: 100_000 };

export const cx = (...parts) => parts.filter(Boolean).join(' ');

export const displayTitle = (note) =>
  note.title.trim() || (note.type === 'todo' ? 'Untitled list' : 'Untitled note');

const dayFormat = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' });
const dayYearFormat = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
const fullFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export const formatFull = (iso) => fullFormat.format(new Date(iso));

export function formatDay(iso) {
  const date = new Date(iso);
  return (date.getFullYear() === new Date().getFullYear() ? dayFormat : dayYearFormat).format(date);
}

export function formatRelative(iso) {
  const minutes = Math.floor((Date.now() - new Date(iso)) / 60_000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 60 * 24) return `${Math.floor(minutes / 60)}h ago`;
  if (minutes < 60 * 24 * 7) return `${Math.floor(minutes / 1440)}d ago`;
  return formatDay(iso);
}

export function progressOf(items) {
  const done = items.filter((item) => item.completed).length;
  return { done, total: items.length, percent: items.length ? Math.round((done / items.length) * 100) : 0 };
}

export function matchesSearch(note, query, labelNames) {
  if (!query) return true;
  const haystack = [note.title, note.content_text, ...note.items.flatMap((item) => [item.text, item.note]), ...labelNames]
    .join('\n')
    .toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .every((word) => haystack.includes(word));
}

/** Preview text; while searching, start near the first match so it is visible. */
export function previewText(note, query) {
  const text = note.content_text.trim().replace(/\n\s*\n/g, '\n');
  const word = query.trim().toLowerCase().split(/\s+/)[0];
  const at = word ? text.toLowerCase().indexOf(word) : -1;
  if (at > 120) return `…${text.slice(at - 30, at + 300)}`;
  return text.slice(0, 320);
}

/** Checklist preview; while searching, matching items come first. */
export function previewItems(note, query, count) {
  const word = query.trim().toLowerCase().split(/\s+/)[0];
  if (!word) return note.items.slice(0, count);
  const hit = (item) => `${item.text}\n${item.note ?? ''}`.toLowerCase().includes(word);
  return [...note.items.filter(hit), ...note.items.filter((item) => !hit(item))].slice(0, count);
}

export function readStorage(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

export function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* only used for conveniences such as window positions */
  }
}
