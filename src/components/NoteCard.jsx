import { memo } from 'react';
import { FileText, ListTodo, RotateCcw, Star, Trash2 } from 'lucide-react';
import IconButton from './IconButton';
import NoteMenu from './NoteMenu';
import { cx, displayTitle, formatDay, formatFull, formatRelative, previewItems, previewText, progressOf } from '../utils/helpers';

const ITEMS_SHOWN = 5;

function TypeTag({ type }) {
  const todo = type === 'todo';
  const Icon = todo ? ListTodo : FileText;
  return (
    <span className="flex items-center gap-1.5 text-xs font-semibold text-soft">
      <Icon className="size-3.5" strokeWidth={2.2} /> {todo ? 'To-do' : 'Plain note'}
    </span>
  );
}

export function Checkbox({ checked, onChange, label, disabled }) {
  return (
    <input
      type="checkbox"
      checked={checked}
      disabled={disabled}
      onChange={onChange}
      aria-label={label}
      className="size-[18px] shrink-0 cursor-pointer rounded accent-brand disabled:cursor-default"
    />
  );
}

function LabelChips({ names }) {
  return names.map((name) => (
    <span key={name} className="bg-tint max-w-32 truncate rounded-md px-2 py-0.5 text-xs font-medium">{name}</span>
  ));
}

function Dates({ note }) {
  return (
    <p className="text-soft text-xs">
      <time dateTime={note.created_at} title={`Created ${formatFull(note.created_at)}`}>Created {formatDay(note.created_at)}</time>
      <span aria-hidden="true"> · </span>
      <time dateTime={note.updated_at} title={`Last modified ${formatFull(note.updated_at)}`}>Edited {formatRelative(note.updated_at)}</time>
    </p>
  );
}

function CardActions({ note, labels, actions, onDeleteForever }) {
  if (note.deleted_at) {
    return (
      <div className="relative z-10 flex">
        <IconButton icon={RotateCcw} label="Restore" onClick={() => actions.restore(note.id)} />
        <IconButton icon={Trash2} label="Delete permanently" onClick={() => onDeleteForever([note.id])} />
      </div>
    );
  }
  return (
    <div className="relative z-10 flex">
      <IconButton
        icon={Star}
        label={note.is_favorite ? 'Remove from favorites' : 'Add to favorites'}
        aria-pressed={note.is_favorite}
        filled={note.is_favorite}
        className={cx(
          note.is_favorite ? 'text-ink' : 'can-hover:opacity-0 can-hover:group-hover:opacity-100 can-hover:group-focus-within:opacity-100',
        )}
        onClick={() => actions.toggleFavorite(note.id)}
      />
      <NoteMenu note={note} labels={labels} actions={actions} onDeleteForever={onDeleteForever} />
    </div>
  );
}

function NoteCard({ note, labels, query, view, onOpen, actions, onDeleteForever }) {
  const names = labels.filter((label) => note.labelIds.includes(label.id)).map((label) => label.name);
  const { done, total, percent } = progressOf(note.items);
  // The title button stretches over the whole card; other controls sit above it.
  const title = (
    <button
      type="button"
      onClick={() => onOpen(note.id)}
      className="text-left after:absolute after:inset-0 after:rounded-2xl after:content-['']"
    >
      {displayTitle(note)}
    </button>
  );
  const shared = { note, labels, actions, onDeleteForever };

  if (view === 'list') {
    return (
      <article
        data-color={note.color}
        className="group bg-note relative flex items-center gap-4 rounded-2xl border border-ink/10 py-2.5 pl-4 pr-2 shadow-card transition-shadow hover:shadow-lift"
      >
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold">{title}</h3>
          <p className="text-soft truncate text-sm">
            {note.type === 'todo'
              ? previewItems(note, query, 4).map((item) => item.note ? `${item.text} — ${item.note}` : item.text).join(', ') || 'No tasks yet'
              : previewText(note, query) || 'Nothing written yet'}
          </p>
        </div>
        <div className="hidden max-w-52 gap-1.5 overflow-hidden lg:flex"><LabelChips names={names} /></div>
        <div className="hidden w-56 shrink-0 whitespace-nowrap sm:block">
          <div className="flex items-center gap-2"><TypeTag type={note.type} />{total > 0 && <span className="text-soft text-xs">{done}/{total}</span>}</div>
          <Dates note={note} />
        </div>
        <CardActions {...shared} />
      </article>
    );
  }

  const shown = previewItems(note, query, ITEMS_SHOWN);
  return (
    <article
      data-color={note.color}
      className="group bg-note relative flex flex-col rounded-2xl border border-ink/10 p-4 shadow-card transition-shadow hover:shadow-lift"
    >
      <div className="-mr-2 -mt-1.5 flex items-center justify-between">
        <TypeTag type={note.type} />
        <CardActions {...shared} />
      </div>
      <h3 className="mt-1 line-clamp-2 text-[17px] font-semibold leading-snug tracking-tight">{title}</h3>

      {note.type === 'todo' ? (
        <>
          {total > 0 && (
            <div className="mt-3 flex items-center gap-3">
              <div className="bg-tint h-1.5 flex-1 overflow-hidden rounded-full">
                <div className="h-full rounded-full bg-brand transition-[width]" style={{ width: `${percent}%` }} />
              </div>
              <span className="text-soft text-xs font-semibold tabular-nums">{done}/{total}</span>
            </div>
          )}
          <ul className="mt-3 space-y-2">
            {shown.map((item) => (
              <li key={item.id} className="flex items-start gap-2.5 text-sm leading-[18px]">
                <span className="relative z-10 flex">
                  <Checkbox
                    checked={item.completed}
                    disabled={!!note.deleted_at}
                    label={item.text}
                    onChange={() => actions.updateItem(note.id, item.id, { completed: !item.completed })}
                  />
                </span>
                <span className="min-w-0">
                  <span className={cx('line-clamp-2 break-words', item.completed && 'text-soft line-through')}>{item.text}</span>
                  {item.note && <span className="text-soft mt-0.5 block line-clamp-2 break-words text-xs">{item.note}</span>}
                </span>
              </li>
            ))}
          </ul>
          {total > shown.length && <p className="text-soft mt-2 text-[13px]">{total - shown.length} more</p>}
          {total === 0 && <p className="text-soft text-sm">No tasks yet</p>}
        </>
      ) : (
        <p className="text-soft mt-1.5 line-clamp-6 whitespace-pre-line break-words text-sm leading-relaxed">
          {previewText(note, query) || 'Nothing written yet'}
        </p>
      )}

      {names.length > 0 && <div className="mt-3.5 flex flex-wrap gap-1.5"><LabelChips names={names} /></div>}
      <div className="mt-3.5"><Dates note={note} /></div>
    </article>
  );
}

export default memo(NoteCard);
