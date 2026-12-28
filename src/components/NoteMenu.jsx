import { useState } from 'react';
import { Archive, ArchiveRestore, Check, MoreHorizontal, Plus, RotateCcw, Tag, Trash2 } from 'lucide-react';
import Popover, { MenuButton } from './Popover';
import IconButton from './IconButton';
import { COLORS, LIMITS, cx, displayTitle } from '../utils/helpers';

/** The "..." menu shared by cards and windows: color, labels, archive, trash. */
export default function NoteMenu({ note, labels, actions, onDeleteForever, size }) {
  return (
    <Popover
      label={`Options for ${displayTitle(note)}`}
      className="w-60"
      trigger={(props) => (
        <IconButton icon={MoreHorizontal} label={`Options for ${displayTitle(note)}`} size={size} {...props} />
      )}
    >
      {(close) => {
        const run = (action) => () => {
          close(false);
          action(note.id);
        };
        if (note.deleted_at) {
          return (
            <>
              <MenuButton icon={RotateCcw} onClick={run(actions.restore)}>Restore</MenuButton>
              <MenuButton icon={Trash2} danger onClick={run(() => onDeleteForever([note.id]))}>Delete permanently</MenuButton>
            </>
          );
        }
        return (
          <>
            <div className="flex justify-between px-2 pb-2 pt-1.5" role="group" aria-label="Color">
              {COLORS.map((color) => (
                <button
                  key={color.id}
                  type="button"
                  title={color.name}
                  aria-label={color.name}
                  aria-pressed={note.color === color.id}
                  data-color={color.id}
                  onClick={() => actions.setColor(note.id, color.id)}
                  className={cx(
                    'bg-note grid size-7 place-items-center rounded-full border',
                    note.color === color.id ? 'border-ink' : 'border-ink/20 hover:border-ink/50',
                  )}
                >
                  {note.color === color.id && <Check className="size-3.5" strokeWidth={3} />}
                </button>
              ))}
            </div>
            <div className="my-1 h-px bg-line" />
            <LabelPicker note={note} labels={labels} actions={actions} />
            <div className="my-1 h-px bg-line" />
            {note.is_archived ? (
              <MenuButton icon={ArchiveRestore} onClick={run(actions.unarchive)}>Restore from archive</MenuButton>
            ) : (
              <MenuButton icon={Archive} onClick={run(actions.archive)}>Archive</MenuButton>
            )}
            <MenuButton icon={Trash2} danger onClick={run(actions.trash)}>Move to Trash</MenuButton>
          </>
        );
      }}
    </Popover>
  );
}

function LabelPicker({ note, labels, actions }) {
  const [name, setName] = useState('');
  const [error, setError] = useState(null);

  const create = async (event) => {
    event.preventDefault();
    setError(null);
    const existing = labels.find((label) => label.name.toLowerCase() === name.trim().toLowerCase());
    try {
      const label = existing ?? (await actions.createLabel(name));
      if (!note.labelIds.includes(label.id)) actions.toggleLabel(note.id, label.id);
      setName('');
    } catch (problem) {
      setError(problem.message);
    }
  };

  return (
    <div role="group" aria-label="Labels">
      <div className="scroll-thin max-h-40 overflow-y-auto">
        {labels.map((label) => {
          const on = note.labelIds.includes(label.id);
          return (
            <MenuButton
              key={label.id}
              icon={Tag}
              aria-pressed={on}
              onClick={() => actions.toggleLabel(note.id, label.id)}
              trailing={on && <Check className="size-4 text-brand-ink" strokeWidth={2.5} />}
            >
              {label.name}
            </MenuButton>
          );
        })}
      </div>
      <form onSubmit={create} className="flex items-center gap-2.5 rounded-lg px-2.5 focus-within:bg-field">
        <Plus className="size-4 shrink-0 text-muted" />
        <input
          value={name}
          maxLength={LIMITS.label}
          onChange={(event) => setName(event.target.value)}
          placeholder="Add a label"
          aria-label="Add a label"
          className="min-w-0 flex-1 bg-transparent py-2 text-sm"
        />
        {name.trim() && <button className="text-sm font-semibold text-brand-ink">Add</button>}
      </form>
      {error && <p role="alert" className="px-2.5 pb-1 text-xs text-danger">{error}</p>}
    </div>
  );
}
