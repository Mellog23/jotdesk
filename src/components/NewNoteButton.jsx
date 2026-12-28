import { FileText, ListTodo, Plus } from 'lucide-react';
import Popover from './Popover';
import { cx } from '../utils/helpers';

const TYPES = [
  { type: 'todo', icon: ListTodo, title: 'To-do list', text: 'Tasks to check off, with progress' },
  { type: 'note', icon: FileText, title: 'Plain note', text: 'Free writing with headings and lists' },
];

export default function NewNoteButton({ onCreate, disabled, floating = false }) {
  return (
    <Popover
      label="Choose what to create"
      className="w-72"
      trigger={(props) => (
        <button
          type="button"
          {...props}
          disabled={disabled}
          className={cx(
            'flex items-center justify-center gap-2 whitespace-nowrap bg-brand font-semibold text-white transition-colors hover:bg-brand-hover disabled:opacity-50',
            floating ? 'size-14 rounded-2xl shadow-window-active' : 'h-11 rounded-xl px-4 text-[15px]',
          )}
          aria-label={floating ? 'New note' : undefined}
        >
          <Plus className={floating ? 'size-6' : 'size-5'} strokeWidth={2.2} />
          {!floating && 'New note'}
        </button>
      )}
    >
      {(close) =>
        TYPES.map(({ type, icon: Icon, title, text }) => (
          <button
            key={type}
            type="button"
            onClick={() => {
              close(false);
              onCreate(type);
            }}
            className="flex w-full items-center gap-3 rounded-lg p-2.5 text-left hover:bg-field"
          >
            <span className="grid size-10 place-items-center rounded-lg bg-brand-soft text-brand-ink">
              <Icon className="size-5" />
            </span>
            <span>
              <span className="block text-sm font-semibold">{title}</span>
              <span className="block text-[13px] text-muted">{text}</span>
            </span>
          </button>
        ))
      }
    </Popover>
  );
}
