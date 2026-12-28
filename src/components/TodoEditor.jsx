import { useEffect, useRef, useState } from 'react';
import { MessageSquareText, Plus, X } from 'lucide-react';
import { Checkbox } from './NoteCard';
import IconButton from './IconButton';
import { LIMITS, cx, progressOf } from '../utils/helpers';

/** Text that wraps like a paragraph but edits like an input. */
function TaskText({ item, onChange, onEnter, onRemove, readOnly }) {
  const ref = useRef(null);

  useEffect(() => {
    // Older browsers without field-sizing need the height set by hand.
    if (CSS.supports('field-sizing', 'content')) return;
    ref.current.style.height = 'auto';
    ref.current.style.height = `${ref.current.scrollHeight}px`;
  }, [item.text]);

  return (
    <textarea
      ref={ref}
      rows={1}
      value={item.text}
      readOnly={readOnly}
      maxLength={LIMITS.item}
      aria-label="Task"
      onChange={(event) => onChange(event.target.value.replace(/\n/g, ' '))}
      onKeyDown={(event) => {
        if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
          event.preventDefault();
          onEnter();
        }
        if (event.key === 'Backspace' && item.text === '') {
          event.preventDefault();
          onRemove();
        }
      }}
      onBlur={() => !readOnly && !item.text.trim() && onRemove()}
      className={cx(
        'min-w-0 flex-1 resize-none overflow-hidden rounded bg-transparent text-[15px] leading-6 [field-sizing:content]',
        item.completed && 'text-muted line-through',
      )}
    />
  );
}

function TodoRow({ item, noteId, actions, readOnly, inputRef }) {
  const [noteExpanded, setNoteExpanded] = useState(Boolean(item.note));

  useEffect(() => {
    if (item.note) setNoteExpanded(true);
  }, [item.note]);

  return (
    <li className="group rounded-lg px-2 py-1.5 hover:bg-field focus-within:bg-field">
      <div className="flex items-start gap-3">
        <span className="mt-[3px] flex">
          <Checkbox checked={item.completed} disabled={readOnly} label={`Mark "${item.text}" as ${item.completed ? 'not done' : 'done'}`} onChange={() => actions.updateItem(noteId, item.id, { completed: !item.completed })} />
        </span>
        <TaskText
          item={item}
          readOnly={readOnly}
          onChange={(text) => actions.updateItem(noteId, item.id, { text })}
          onEnter={() => inputRef.current.focus()}
          onRemove={() => actions.removeItems(noteId, [item.id])}
        />
        {!readOnly && (
          <IconButton
            icon={MessageSquareText}
            label={`${noteExpanded ? 'Hide' : item.note ? 'Edit' : 'Add'} note for "${item.text}"`}
            aria-expanded={noteExpanded}
            active={noteExpanded}
            size="size-6"
            className="can-hover:opacity-0 can-hover:group-hover:opacity-100 can-hover:group-focus-within:opacity-100"
            onClick={() => setNoteExpanded((expanded) => !expanded)}
          />
        )}
        {!readOnly && (
          <IconButton icon={X} label={`Delete task "${item.text}"`} size="size-6" className="can-hover:opacity-0 can-hover:group-hover:opacity-100 focus-visible:opacity-100" onClick={() => actions.removeItems(noteId, [item.id])} />
        )}
      </div>
      {noteExpanded && (
        <textarea
          value={item.note ?? ''}
          readOnly={readOnly}
          maxLength={LIMITS.itemNote}
          aria-label={`Note for "${item.text}"`}
          placeholder="Add a note about this bullet"
          onChange={(event) => actions.updateItem(noteId, item.id, { note: event.target.value })}
          className="ml-[30px] mt-1.5 min-h-12 w-[calc(100%-30px)] resize-y rounded-md bg-transparent px-2 py-1 text-[13px] leading-5 text-soft placeholder:text-muted focus-visible:bg-field"
        />
      )}
    </li>
  );
}

export default function TodoEditor({ note, actions, readOnly, autoFocus }) {
  const [draft, setDraft] = useState('');
  const input = useRef(null);
  const list = useRef(null);
  const { done, total, percent } = progressOf(note.items);

  useEffect(() => {
    if (autoFocus) input.current?.focus();
  }, [autoFocus]);

  const add = (event) => {
    event?.preventDefault();
    if (!draft.trim()) return;
    actions.addItem(note.id, draft);
    setDraft('');
    input.current.focus();
    requestAnimationFrame(() => list.current?.scrollTo({ top: list.current.scrollHeight }));
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="px-5 pb-3">
        <div className="flex items-center justify-between text-[13px]">
          <span className="font-semibold">{total ? `${done} of ${total} done` : 'No tasks yet'}</span>
          {done > 0 && !readOnly ? (
            <button type="button" className="rounded font-medium text-brand-ink hover:underline" onClick={() => actions.removeItems(note.id, note.items.filter((item) => item.completed).map((item) => item.id))}>
              Clear completed
            </button>
          ) : (
            <span className="text-muted">{percent}%</span>
          )}
        </div>
        <div role="progressbar" aria-label="Tasks completed" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} className="mt-2 h-1.5 overflow-hidden rounded-full bg-field">
          <div className="h-full rounded-full bg-brand transition-[width] duration-300" style={{ width: `${percent}%` }} />
        </div>
      </div>

      <ul ref={list} className="scroll-thin min-h-0 flex-1 overflow-y-auto px-3">
        {note.items.map((item) => (
          <TodoRow key={item.id} item={item} noteId={note.id} actions={actions} readOnly={readOnly} inputRef={input} />
        ))}
      </ul>

      {!readOnly && (
        <form onSubmit={add} className="flex gap-2 p-4 pt-3">
          <input
            ref={input}
            value={draft}
            maxLength={LIMITS.item}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={() => {
              // Don't lose a task that was typed but never submitted.
              if (draft.trim()) {
                actions.addItem(note.id, draft);
                setDraft('');
              }
            }}
            placeholder="Add a task"
            aria-label="Add a task"
            className="h-11 min-w-0 flex-1 rounded-xl border border-line bg-raised px-3.5 text-[15px] focus:border-brand"
          />
          <button onMouseDown={(event) => event.preventDefault()} disabled={!draft.trim()} aria-label="Add task" title="Add task" className="grid size-11 place-items-center rounded-xl bg-brand text-white transition-colors hover:bg-brand-hover disabled:bg-field disabled:text-muted">
            <Plus className="size-5" />
          </button>
        </form>
      )}
    </div>
  );
}
