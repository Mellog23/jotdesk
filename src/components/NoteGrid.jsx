import NoteCard from './NoteCard';
import { useElementSize } from '../hooks/useElementSize';

const COLUMN_WIDTH = 264;

/** Masonry that reads left to right, so sort order stays obvious. */
export default function NoteGrid({ notes, view, ...cardProps }) {
  const [ref, { w }] = useElementSize();
  if (view === 'list') {
    return (
      <div className="space-y-2.5">
        {notes.map((note) => <NoteCard key={note.id} note={note} view={view} {...cardProps} />)}
      </div>
    );
  }
  const count = Math.max(1, Math.min(5, Math.floor((w + 20) / (COLUMN_WIDTH + 20))));
  const columns = Array.from({ length: count }, (_, index) => notes.filter((_, n) => n % count === index));
  return (
    <div ref={ref} className="flex items-start gap-5">
      {columns.map((column, index) => (
        <div key={index} className="flex min-w-0 flex-1 flex-col gap-5">
          {column.map((note) => <NoteCard key={note.id} note={note} view={view} {...cardProps} />)}
        </div>
      ))}
    </div>
  );
}
