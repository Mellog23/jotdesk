import { Archive, FileText, ListTodo, SearchX, Star, Tag, Trash2 } from 'lucide-react';

const COPY = {
  all: { icon: FileText, title: 'Your desk is clear', text: 'Start a plain note or a to-do list. Each one opens in its own window, so you can keep several side by side.' },
  todo: { icon: ListTodo, title: 'No to-do lists yet', text: 'Make a list, add tasks, and check them off here or right on the card.' },
  favorites: { icon: Star, title: 'No favorites yet', text: 'Select the star on any note to keep it within reach.' },
  archive: { icon: Archive, title: 'Archive is empty', text: 'Archive notes you are finished with but want to keep. Search and restore them from here.' },
  trash: { icon: Trash2, title: 'Trash is empty', text: 'Deleted notes wait here until you restore them or delete them permanently.' },
  label: { icon: Tag, title: 'No notes with this label', text: "Add the label from any note's menu, or create a note here to have it applied." },
};

export default function EmptyState({ section, query, onClearSearch, onCreate }) {
  const { icon: Icon, title, text } = query
    ? { icon: SearchX, title: `Nothing matches "${query}"`, text: 'Check the spelling or try fewer words.' }
    : COPY[section];
  const button = 'rounded-xl border border-line bg-raised px-4 py-2.5 text-sm font-semibold transition-colors hover:border-brand hover:text-brand-ink';
  return (
    <div className="mx-auto flex max-w-sm flex-col items-center py-[12vh] text-center">
      <div className="relative mb-6 h-24 w-28" aria-hidden="true">
        <div data-color="lavender" className="bg-note absolute left-0 top-3 size-16 -rotate-6 rounded-2xl" />
        <div data-color="sand" className="bg-note absolute right-0 top-0 size-16 rotate-6 rounded-2xl" />
        <div className="absolute bottom-0 left-1/2 grid size-16 -translate-x-1/2 place-items-center rounded-2xl border border-line bg-raised shadow-lift">
          <Icon className="size-7 text-brand-ink" strokeWidth={1.7} />
        </div>
      </div>
      <h2 className="text-xl font-bold tracking-tight [overflow-wrap:anywhere]">{title}</h2>
      <p className="mt-2 text-[15px] text-muted">{text}</p>
      <div className="mt-6 flex gap-2.5">
        {query ? (
          <button type="button" className={button} onClick={onClearSearch}>Clear search</button>
        ) : (
          <>
            {['all', 'todo', 'label'].includes(section) && <button type="button" className={button} onClick={() => onCreate('todo')}>New to-do list</button>}
            {['all', 'label'].includes(section) && <button type="button" className={button} onClick={() => onCreate('note')}>New plain note</button>}
          </>
        )}
      </div>
    </div>
  );
}
