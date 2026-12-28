import { Archive, FileText, ListTodo, LogOut, Settings2, Star, Tag, Trash2, X } from 'lucide-react';
import Logo from './Logo';
import ThemeToggle from './ThemeToggle';
import IconButton from './IconButton';
import { cx, displayTitle, formatRelative } from '../utils/helpers';

export const SECTIONS = [
  { id: 'all', name: 'All notes', icon: FileText },
  { id: 'todo', name: 'To-do lists', icon: ListTodo },
  { id: 'favorites', name: 'Favorites', icon: Star },
  { id: 'archive', name: 'Archive', icon: Archive },
  { id: 'trash', name: 'Trash', icon: Trash2 },
];

function NavItem({ icon: Icon, name, count, active, compact, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={compact ? name : undefined}
      aria-label={compact ? `${name}, ${count}` : undefined}
      aria-current={active ? 'page' : undefined}
      className={cx(
        'relative flex h-10 w-full items-center rounded-lg text-[15px] font-medium transition-colors',
        compact ? 'justify-center' : 'gap-3 px-3',
        active ? 'bg-raised text-brand-ink shadow-card' : 'hover:bg-tint',
      )}
    >
      {active && <span className="absolute -left-3 h-6 w-1 rounded-r-full bg-brand" />}
      <Icon className="size-[18px] shrink-0" strokeWidth={active ? 2.2 : 1.9} />
      {!compact && (
        <>
          <span className="min-w-0 flex-1 truncate text-left">{name}</span>
          {count > 0 && (
            <span className={cx('rounded-md px-1.5 text-xs font-semibold leading-5 tabular-nums', active ? 'bg-brand-soft' : 'text-muted')}>{count}</span>
          )}
        </>
      )}
    </button>
  );
}

const Heading = ({ children, action }) => (
  <div className="mt-6 flex h-7 items-center justify-between pl-3">
    <h2 className="text-[13px] font-semibold text-muted">{children}</h2>
    {action}
  </div>
);

/** `compact` is the icon rail used on tablets; `onClose` is set in the phone drawer. */
export default function Sidebar({ section, onSelect, counts, labels, recent, onOpenNote, onManageLabels, theme, onToggleTheme, email, onSignOut, compact = false, onClose }) {
  return (
    <div className={cx('flex h-full flex-col px-3 pb-3 pt-5', compact ? 'w-16' : 'w-64')}>
      <div className={cx('flex items-center', compact ? 'justify-center' : 'justify-between pl-3')}>
        <Logo compact={compact} />
        {onClose && <IconButton icon={X} label="Close menu" onClick={onClose} />}
      </div>

      <nav aria-label="Notes" className="scroll-thin -mx-3 mt-6 min-h-0 flex-1 overflow-y-auto px-3">
        <div className="space-y-0.5">
          {SECTIONS.map(({ id, name, icon }) => (
            <NavItem key={id} icon={icon} name={name} count={counts[id]} compact={compact} active={section === id} onClick={() => onSelect(id)} />
          ))}
        </div>

        {compact ? (
          <button type="button" title="Labels" aria-label="Manage labels" onClick={onManageLabels} className="mt-4 grid h-10 w-full place-items-center rounded-lg hover:bg-tint">
            <Tag className="size-[18px]" strokeWidth={1.9} />
          </button>
        ) : (
          <>
            <Heading action={<IconButton icon={Settings2} label="Manage labels" size="size-7" onClick={onManageLabels} />}>Labels</Heading>
            {labels.length ? (
              <div className="mt-1 space-y-0.5">
                {labels.map((label) => (
                  <NavItem key={label.id} icon={Tag} name={label.name} count={counts[`label:${label.id}`]} active={section === `label:${label.id}`} onClick={() => onSelect(`label:${label.id}`)} />
                ))}
              </div>
            ) : (
              <button type="button" onClick={onManageLabels} className="mt-1 h-10 w-full rounded-lg px-3 text-left text-sm text-muted hover:bg-tint hover:text-ink">Add your first label</button>
            )}

            {recent.length > 0 && (
              <>
                <Heading>Recently edited</Heading>
                <div className="mt-1 space-y-0.5">
                  {recent.map((note) => (
                    <button key={note.id} type="button" onClick={() => onOpenNote(note.id)} className="flex h-9 w-full items-center gap-2.5 rounded-lg px-3 text-sm hover:bg-tint">
                      <span data-color={note.color} className="bg-note size-3 shrink-0 rounded border border-ink/25" />
                      <span className="min-w-0 flex-1 truncate text-left">{displayTitle(note)}</span>
                      <span className="shrink-0 text-xs text-muted">{formatRelative(note.updated_at).replace(' ago', '')}</span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </nav>

      <div className="mt-3 border-t border-line pt-3">
        <ThemeToggle theme={theme} onToggle={onToggleTheme} compact={compact} />
        <button type="button" onClick={onSignOut} title={`Sign out ${email}`} aria-label="Sign out" className={cx('flex h-10 w-full items-center rounded-lg text-sm font-medium hover:bg-tint', compact ? 'justify-center' : 'gap-3 px-3')}>
          <LogOut className="size-[18px] shrink-0" strokeWidth={1.9} />
          {!compact && <span className="min-w-0 flex-1 truncate text-left">Sign out <span className="font-normal text-muted">{email}</span></span>}
        </button>
      </div>
    </div>
  );
}
