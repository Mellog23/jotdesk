import { Suspense, lazy, useEffect, useRef } from 'react';
import { Loader2, X } from 'lucide-react';
import TodoEditor from './TodoEditor';
import { LIMITS, formatFull } from '../utils/helpers';

// The rich text engine is the heaviest part of the app, so load it on first use.
const RichTextEditor = lazy(() => import('./RichTextEditor'));

/** Everything inside a window below its title bar. */
export default function NoteEditor({ note, labels, actions, isNew }) {
  const title = useRef(null);
  const readOnly = !!note.deleted_at;
  const noteLabels = labels.filter((label) => note.labelIds.includes(label.id));

  useEffect(() => {
    if (isNew) title.current.focus();
  }, [isNew]);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {readOnly && (
        <div className="flex items-center justify-between gap-3 bg-field px-5 py-2 text-sm">
          <span>This note is in Trash.</span>
          <button type="button" className="font-semibold text-brand-ink hover:underline" onClick={() => actions.restore(note.id)}>Restore to edit</button>
        </div>
      )}
      <div className="px-5 pb-4 pt-4">
        <input
          ref={title}
          value={note.title}
          readOnly={readOnly}
          maxLength={LIMITS.title}
          onChange={(event) => actions.setTitle(note.id, event.target.value)}
          placeholder={note.type === 'todo' ? 'List title' : 'Note title'}
          aria-label="Title"
          className="w-full bg-transparent text-2xl font-bold tracking-tight"
        />
        <dl className="mt-2.5 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[13px]">
          <dt className="text-muted">Created</dt>
          <dd>{formatFull(note.created_at)}</dd>
          <dt className="text-muted">Last modified</dt>
          <dd>{formatFull(note.updated_at)}</dd>
          {noteLabels.length > 0 && (
            <>
              <dt className="self-center text-muted">Labels</dt>
              <dd className="flex flex-wrap gap-1.5">
                {noteLabels.map((label) => (
                  <span key={label.id} className="flex items-center gap-1 rounded-md bg-brand-soft px-2 py-0.5 text-xs font-medium text-brand-ink">
                    {label.name}
                    {!readOnly && (
                      <button type="button" aria-label={`Remove label ${label.name}`} onClick={() => actions.toggleLabel(note.id, label.id)} className="-mr-1 rounded p-0.5 hover:bg-tint">
                        <X className="size-3" />
                      </button>
                    )}
                  </span>
                ))}
              </dd>
            </>
          )}
        </dl>
      </div>
      {note.type === 'todo' ? (
        <TodoEditor note={note} actions={actions} readOnly={readOnly} />
      ) : (
        <Suspense fallback={<div className="grid flex-1 place-items-center"><Loader2 className="size-5 animate-spin text-muted" /></div>}>
          <RichTextEditor content={note.content} readOnly={readOnly} onChange={(html, text) => actions.setContent(note.id, html, text)} />
        </Suspense>
      )}
    </div>
  );
}
