import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { DatabaseZap } from 'lucide-react';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import Header, { SORTS } from '../components/Header';
import LabelManager from '../components/LabelManager';
import NewNoteButton from '../components/NewNoteButton';
import NoteGrid from '../components/NoteGrid';
import Sidebar, { SECTIONS } from '../components/Sidebar';
import Toasts from '../components/Toasts';
import WindowLayer from '../components/WindowLayer';
import { useElementSize } from '../hooks/useElementSize';
import { useNotes } from '../hooks/useNotes';
import { useWindows } from '../hooks/useWindows';
import { supabase } from '../lib/supabase';
import { displayTitle, matchesSearch, readStorage, writeStorage } from '../utils/helpers';

const isActive = (note) => !note.deleted_at && !note.is_archived;

const inSection = {
  all: isActive,
  todo: (note) => isActive(note) && note.type === 'todo',
  favorites: (note) => isActive(note) && note.is_favorite,
  archive: (note) => !note.deleted_at && note.is_archived,
  trash: (note) => !!note.deleted_at,
};

const belongs = (note, section) =>
  section.startsWith('label:')
    ? isActive(note) && note.labelIds.includes(section.slice(6))
    : inSection[section](note);

const byDate = (key) => (a, b) => new Date(b[key]) - new Date(a[key]);
const sorters = {
  updated_at: byDate('updated_at'),
  created_at: byDate('created_at'),
  title: (a, b) => displayTitle(a).localeCompare(displayTitle(b), undefined, { numeric: true }),
};

function useToasts() {
  const [toasts, setToasts] = useState([]);
  const dismiss = useCallback((id) => setToasts((list) => list.filter((toast) => toast.id !== id)), []);
  const notify = useCallback(
    (toast) => {
      const id = crypto.randomUUID();
      setToasts((list) => [...list.slice(-2), { ...toast, id }]);
      setTimeout(() => dismiss(id), toast.tone === 'error' ? 9000 : 6000);
    },
    [dismiss],
  );
  return { toasts, notify, dismiss };
}

export default function Dashboard({ user, theme, toggleTheme }) {
  const { toasts, notify, dismiss } = useToasts();
  const { notes, labels, load, saveStates, actions } = useNotes(user.id, notify);
  const { windows, windowActions } = useWindows(user.id);
  const [workspaceRef, workspace] = useElementSize();
  const workspaceSize = useRef(workspace);
  workspaceSize.current = workspace;

  const [selected, setSection] = useState('all');
  const [query, setQuery] = useState('');
  const [prefs, setPrefs] = useState(() => {
    const saved = readStorage('jotdesk:prefs', {});
    return {
      view: saved.view === 'list' ? 'list' : 'grid',
      sort: SORTS.some((option) => option.id === saved.sort) ? saved.sort : 'updated_at',
    };
  });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [managingLabels, setManagingLabels] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const [newNoteId, setNewNoteId] = useState(null);

  // A label that was just deleted can't stay selected.
  const section =
    selected.startsWith('label:') && !labels.some((label) => `label:${label.id}` === selected) ? 'all' : selected;

  useEffect(() => writeStorage('jotdesk:prefs', prefs), [prefs]);

  useEffect(() => {
    if (load.status === 'ready') windowActions.prune(new Set(notes.map((note) => note.id)));
  }, [load.status, notes, windowActions]);

  const search = useDeferredValue(query.trim());
  const shown = useMemo(() => {
    const labelName = new Map(labels.map((label) => [label.id, label.name]));
    return notes
      .filter((note) => belongs(note, section))
      .filter((note) => matchesSearch(note, search, note.labelIds.map((id) => labelName.get(id) ?? '')))
      .sort(sorters[prefs.sort]);
  }, [notes, labels, section, search, prefs.sort]);

  const counts = useMemo(() => {
    const keys = [...SECTIONS.map((entry) => entry.id), ...labels.map((label) => `label:${label.id}`)];
    return Object.fromEntries(keys.map((key) => [key, notes.filter((note) => belongs(note, key)).length]));
  }, [notes, labels]);

  const recent = useMemo(() => notes.filter(isActive).sort(sorters.updated_at).slice(0, 4), [notes]);

  // One indicator for the whole desk: a failure outranks saving, which outranks saved.
  const overallSave = useMemo(() => {
    const states = Object.values(saveStates);
    return states.find((state) => state.status === 'error') ?? states.find((state) => state.status === 'saving');
  }, [saveStates]);

  const openNote = useCallback(
    (id) => {
      setDrawerOpen(false);
      windowActions.open(id, workspaceSize.current);
    },
    [windowActions],
  );

  const createNote = useCallback(
    (type) => {
      const extra = {};
      if (section.startsWith('label:')) extra.labelId = section.slice(6);
      if (section === 'favorites') extra.is_favorite = true;
      const id = actions.createNote(type, extra);
      // Go somewhere the new note is visible.
      if (section === 'archive' || section === 'trash' || (section === 'todo' && type === 'note')) setSection('all');
      setQuery('');
      setNewNoteId(id);
      openNote(id);
    },
    [actions, openNote, section],
  );

  const askDeleteForever = useCallback(
    (ids) =>
      setConfirm({
        title: ids.length === 1 ? 'Delete this note permanently?' : `Delete ${ids.length} notes permanently?`,
        body: `This removes ${ids.length === 1 ? 'it' : 'them'} from Supabase for good. It can't be undone.`,
        confirmLabel: 'Delete permanently',
        onConfirm: () => actions.deleteForever(ids),
      }),
    [actions],
  );

  const signOut = async () => {
    const leave = async () => {
      const { error } = await supabase.auth.signOut({ scope: 'local' });
      if (error) notify({ message: `Couldn't sign out. ${error.message}`, tone: 'error' });
    };
    if (await actions.saveAll()) return leave();
    setConfirm({
      title: 'Some changes are not saved yet',
      body: 'They are kept in this browser and will be sent the next time you sign in here. Until then, other devices will not have them.',
      confirmLabel: 'Sign out anyway',
      onConfirm: leave,
    });
  };

  const title = section.startsWith('label:')
    ? labels.find((label) => `label:${label.id}` === section).name
    : SECTIONS.find((entry) => entry.id === section).name;

  const sidebarProps = {
    section,
    counts,
    labels,
    recent,
    theme,
    email: user.email,
    onOpenNote: openNote,
    onToggleTheme: toggleTheme,
    onSignOut: signOut,
    onSelect: (id) => {
      setSection(id);
      setDrawerOpen(false);
    },
    onManageLabels: () => {
      setManagingLabels(true);
      setDrawerOpen(false);
    },
  };
  const noteProps = { labels, actions, onDeleteForever: askDeleteForever };

  return (
    <div className="flex h-dvh overflow-hidden">
      <aside className="hidden shrink-0 xl:block"><Sidebar {...sidebarProps} /></aside>
      <aside className="hidden shrink-0 md:block xl:hidden"><Sidebar {...sidebarProps} compact /></aside>
      {drawerOpen && <Drawer onClose={() => setDrawerOpen(false)}><Sidebar {...sidebarProps} onClose={() => setDrawerOpen(false)} /></Drawer>}

      <main ref={workspaceRef} className="relative min-w-0 flex-1 bg-canvas md:my-3 md:mr-3 md:rounded-[20px] md:border md:border-line">
        <div className="flex h-full flex-col">
          <Header
            title={title}
            ready={load.status === 'ready'}
            count={shown.length}
            query={query}
            onQuery={setQuery}
            view={prefs.view}
            onView={(view) => setPrefs((current) => ({ ...current, view }))}
            sort={prefs.sort}
            onSort={(sort) => setPrefs((current) => ({ ...current, sort }))}
            saveState={overallSave}
            onRetrySave={actions.retrySave}
            onOpenMenu={() => setDrawerOpen(true)}
            onCreate={createNote}
            extraAction={
              section === 'trash' && counts.trash > 0 && (
                <button type="button" onClick={() => askDeleteForever(notes.filter(inSection.trash).map((note) => note.id))} className="h-10 whitespace-nowrap rounded-xl px-3 text-sm font-semibold text-danger hover:bg-danger-soft">
                  Empty Trash
                </button>
              )
            }
          />
          <div className="scroll-thin min-h-0 flex-1 overflow-y-auto px-4 pb-24 pt-1 md:px-7">
            {load.status === 'loading' && <LoadingCards />}
            {load.status === 'error' && <LoadError message={load.error} onRetry={actions.retryLoad} />}
            {load.status === 'ready' &&
              (shown.length ? (
                <NoteGrid notes={shown} view={prefs.view} query={search} onOpen={openNote} {...noteProps} />
              ) : (
                <EmptyState section={section.startsWith('label:') ? 'label' : section} query={search} onClearSearch={() => setQuery('')} onCreate={createNote} />
              ))}
          </div>
        </div>
        <div className="absolute bottom-5 right-5 z-20 md:hidden"><NewNoteButton floating onCreate={createNote} disabled={load.status !== 'ready'} /></div>
        {load.status === 'ready' && (
          <WindowLayer windows={windows} notes={notes} workspace={workspace} saveStates={saveStates} newNoteId={newNoteId} windowActions={windowActions} {...noteProps} />
        )}
      </main>

      {managingLabels && <LabelManager labels={labels} actions={actions} onClose={() => setManagingLabels(false)} />}
      {confirm && <ConfirmDialog {...confirm} onClose={() => setConfirm(null)} />}
      <Toasts toasts={toasts} dismiss={dismiss} />
    </div>
  );
}

function Drawer({ onClose, children }) {
  useEffect(() => {
    const onKeyDown = (event) => event.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Menu">
      <div className="absolute inset-0 bg-[rgb(12_14_24/0.45)]" onClick={onClose} />
      <div className="absolute inset-y-0 left-0 bg-rail shadow-window-active">{children}</div>
    </div>
  );
}

function LoadingCards() {
  return (
    <div role="status" aria-label="Loading notes" className="grid grid-cols-[repeat(auto-fill,minmax(264px,1fr))] items-start gap-5">
      {[176, 232, 148, 204, 164, 190].map((height) => (
        <div key={height} className="animate-pulse rounded-2xl bg-field" style={{ height }} />
      ))}
    </div>
  );
}

function LoadError({ message, onRetry }) {
  return (
    <div role="alert" className="mx-auto flex max-w-sm flex-col items-center py-[12vh] text-center">
      <DatabaseZap className="size-9 text-danger" strokeWidth={1.6} />
      <h2 className="mt-4 text-xl font-bold tracking-tight">Your notes didn't load</h2>
      <p className="mt-2 text-[15px] text-muted">{message}</p>
      <button type="button" onClick={onRetry} className="mt-6 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-hover">Try again</button>
    </div>
  );
}
