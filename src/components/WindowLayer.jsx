import { useMemo } from 'react';
import FloatingNoteWindow from './FloatingNoteWindow';
import { cx, displayTitle } from '../utils/helpers';

const DOCK_HEIGHT = 60;

/** Holds every open window plus the dock of minimized ones. */
export default function WindowLayer({ windows, notes, workspace, saveStates, newNoteId, windowActions, ...shared }) {
  const compact = workspace.w < 640;
  const byId = useMemo(() => new Map(notes.map((note) => [note.id, note])), [notes]);
  const open = windows.filter((win) => byId.has(win.id));
  const minimized = open.filter((win) => win.minimized);
  const visible = open.filter((win) => !win.minimized);
  const topZ = Math.max(0, ...visible.map((win) => win.z));
  const h = workspace.h - (minimized.length && !compact ? DOCK_HEIGHT : 0);
  const bounds = useMemo(() => ({ w: workspace.w, h }), [workspace.w, h]);

  if (!workspace.w) return null;
  return (
    <div className="pointer-events-none absolute inset-0 isolate z-30 overflow-hidden rounded-[inherit]">
      {minimized.length > 0 && (
        <div className="absolute inset-x-0 bottom-0 flex h-[60px] items-center justify-center px-4 max-sm:justify-start max-sm:pr-24">
          <ul aria-label="Minimized windows" className="scroll-thin pointer-events-auto flex max-w-full gap-1.5 overflow-x-auto rounded-2xl border border-line bg-raised p-1.5 shadow-window">
            {minimized.map((win) => {
              const note = byId.get(win.id);
              return (
                <li key={win.id}>
                  <button type="button" data-color={note.color} title={`Reopen ${displayTitle(note)}`} onClick={() => windowActions.open(win.id, bounds)} className={cx('bg-note h-9 max-w-44 truncate rounded-xl border border-ink/10 px-3 text-sm font-semibold hover:border-ink/40')}>
                    {displayTitle(note)}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {open.map((win) => (
        <FloatingNoteWindow
          key={win.id}
          win={win}
          note={byId.get(win.id)}
          bounds={bounds}
          compact={compact}
          active={!win.minimized && win.z === topZ}
          isNew={win.id === newNoteId}
          saveState={saveStates[win.id]}
          windowActions={windowActions}
          {...shared}
        />
      ))}
    </div>
  );
}
