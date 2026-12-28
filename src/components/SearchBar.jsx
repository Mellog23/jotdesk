import { useEffect, useRef } from 'react';
import { Search, X } from 'lucide-react';

export default function SearchBar({ value, onChange }) {
  const input = useRef(null);

  useEffect(() => {
    const onKeyDown = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        input.current.focus();
        input.current.select();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="flex h-10 min-w-0 flex-1 items-center gap-2.5 rounded-xl bg-field px-3.5 ring-brand focus-within:ring-2">
      <Search className="size-[18px] shrink-0 text-muted" />
      <input
        ref={input}
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => event.key === 'Escape' && onChange('')}
        placeholder="Search notes"
        aria-label="Search notes"
        className="h-full min-w-0 flex-1 bg-transparent text-[15px]"
      />
      {value ? (
        <button type="button" aria-label="Clear search" onClick={() => { onChange(''); input.current.focus(); }} className="rounded-md p-1 text-muted hover:text-ink">
          <X className="size-4" />
        </button>
      ) : (
        <kbd className="hidden font-sans text-xs text-muted lg:block">Ctrl K</kbd>
      )}
    </div>
  );
}
