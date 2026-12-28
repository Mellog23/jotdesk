import { ArrowUpDown, Check, LayoutGrid, List, Menu } from 'lucide-react';
import IconButton from './IconButton';
import NewNoteButton from './NewNoteButton';
import Popover, { MenuButton } from './Popover';
import SaveStatus from './SaveStatus';
import SearchBar from './SearchBar';
import { cx } from '../utils/helpers';

export const SORTS = [
  { id: 'updated_at', name: 'Last modified' },
  { id: 'created_at', name: 'Date created' },
  { id: 'title', name: 'Title' },
];

const VIEWS = [
  { id: 'grid', name: 'Grid view', icon: LayoutGrid },
  { id: 'list', name: 'List view', icon: List },
];

export default function Header({ title, count, query, onQuery, view, onView, sort, onSort, saveState, onRetrySave, onOpenMenu, onCreate, extraAction, ready }) {
  return (
    <header className="px-4 pt-4 md:px-7 md:pt-5">
      <div className="flex items-center gap-3">
        <IconButton icon={Menu} label="Open menu" onClick={onOpenMenu} size="size-10" className="-ml-1 md:hidden" />
        <SearchBar value={query} onChange={onQuery} />
        {ready && <SaveStatus state={saveState} onRetry={onRetrySave} />}
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-3 pb-5 pt-6">
        <span className="h-8 w-3.5 shrink-0 rounded bg-marker" aria-hidden="true" />
        <h1 className="min-w-0 truncate text-[28px] font-bold leading-9 tracking-tight md:text-[32px]">{title}</h1>
        {ready && <span className="mt-1.5 text-sm text-muted">{count} {count === 1 ? 'note' : 'notes'}</span>}
        <div className="ml-auto flex items-center gap-2">
          {extraAction}
          <Popover
            label="Sort notes"
            className="w-48"
            trigger={(props) => (
              <button type="button" {...props} aria-label="Sort notes" title="Sort notes" className="flex h-10 items-center gap-2 rounded-xl px-3 text-sm font-medium hover:bg-field">
                <ArrowUpDown className="size-4" />
                <span className="hidden lg:inline">{SORTS.find((option) => option.id === sort).name}</span>
              </button>
            )}
          >
            {(close) =>
              SORTS.map((option) => (
                <MenuButton key={option.id} aria-pressed={sort === option.id} trailing={sort === option.id && <Check className="size-4" />} onClick={() => { onSort(option.id); close(); }}>
                  {option.name}
                </MenuButton>
              ))
            }
          </Popover>
          <div className="flex rounded-xl bg-field p-1" role="group" aria-label="Layout">
            {VIEWS.map(({ id, name, icon: Icon }) => (
              <button key={id} type="button" title={name} aria-label={name} aria-pressed={view === id} onClick={() => onView(id)} className={cx('grid h-8 w-9 place-items-center rounded-lg transition-colors', view === id ? 'bg-raised text-brand-ink shadow-card' : 'text-muted hover:text-ink')}>
                <Icon className="size-[18px]" />
              </button>
            ))}
          </div>
          <div className="hidden md:block"><NewNoteButton onCreate={onCreate} disabled={!ready} /></div>
        </div>
      </div>
    </header>
  );
}
