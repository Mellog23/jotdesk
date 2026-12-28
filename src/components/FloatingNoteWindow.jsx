import { memo, useRef, useState } from 'react';
import { Copy, FileText, ListTodo, Minus, Square, Star, X } from 'lucide-react';
import IconButton from './IconButton';
import NoteEditor from './NoteEditor';
import NoteMenu from './NoteMenu';
import SaveStatus from './SaveStatus';
import { MIN_HEIGHT, MIN_WIDTH, clampRect } from '../hooks/useWindows';
import { cx, displayTitle } from '../utils/helpers';

const HANDLES = {
  n: '-top-1 inset-x-3 h-2 cursor-ns-resize',
  s: '-bottom-1 inset-x-3 h-2 cursor-ns-resize',
  e: '-right-1 inset-y-3 w-2 cursor-ew-resize',
  w: '-left-1 inset-y-3 w-2 cursor-ew-resize',
  ne: '-right-1 -top-1 size-4 cursor-nesw-resize',
  sw: '-bottom-1 -left-1 size-4 cursor-nesw-resize',
  nw: '-left-1 -top-1 size-4 cursor-nwse-resize',
  se: '-bottom-1 -right-1 size-4 cursor-nwse-resize',
};

/** New rectangle after dragging one edge or corner, held inside the workspace. */
function resizeRect(rect, edge, dx, dy, bounds) {
  const minW = Math.min(MIN_WIDTH, bounds.w);
  const minH = Math.min(MIN_HEIGHT, bounds.h);
  let { x, y } = rect;
  let right = x + rect.w;
  let bottom = y + rect.h;
  if (edge.includes('e')) right = Math.min(Math.max(right + dx, x + minW), bounds.w);
  if (edge.includes('s')) bottom = Math.min(Math.max(bottom + dy, y + minH), bounds.h);
  if (edge.includes('w')) x = Math.max(Math.min(x + dx, right - minW), 0);
  if (edge.includes('n')) y = Math.max(Math.min(y + dy, bottom - minH), 0);
  return { x, y, w: right - x, h: bottom - y };
}

function FloatingNoteWindow({ win, note, labels, bounds, compact, active, isNew, saveState, actions, windowActions, onDeleteForever }) {
  // While dragging, the rectangle lives here so only this window re-renders.
  const [live, setLive] = useState(null);
  const gesture = useRef(null);
  const { id } = win;
  const filled = compact || win.maximized;
  const rect = filled ? { x: 0, y: 0, w: bounds.w, h: bounds.h } : clampRect(live ?? win, bounds);
  const TypeIcon = note.type === 'todo' ? ListTodo : FileText;

  const startGesture = (event, edge) => {
    if (filled || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    gesture.current = { edge, startX: event.clientX, startY: event.clientY, rect, next: rect };
  };
  const moveGesture = (event) => {
    const g = gesture.current;
    if (!g) return;
    const dx = event.clientX - g.startX;
    const dy = event.clientY - g.startY;
    g.next = g.edge
      ? resizeRect(g.rect, g.edge, dx, dy, bounds)
      : clampRect({ ...g.rect, x: g.rect.x + dx, y: g.rect.y + dy }, bounds);
    setLive(g.next);
  };
  const endGesture = () => {
    if (!gesture.current) return;
    windowActions.place(id, gesture.current.next);
    gesture.current = null;
    setLive(null);
  };
  const gestureProps = (edge) => ({
    onPointerDown: (event) => startGesture(event, edge),
    onPointerMove: moveGesture,
    onPointerUp: endGesture,
    onPointerCancel: endGesture,
  });

  /** Arrow keys move the window from its title bar; with Shift they resize it. */
  const onTitleKeyDown = (event) => {
    if (filled || event.target !== event.currentTarget) return;
    const step = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }[event.key];
    if (!step) return;
    event.preventDefault();
    windowActions.place(
      id,
      event.shiftKey
        ? resizeRect(rect, 'se', ...step, bounds)
        : clampRect({ ...rect, x: rect.x + step[0], y: rect.y + step[1] }, bounds),
    );
  };

  return (
    <section
      aria-label={displayTitle(note)}
      hidden={win.minimized}
      data-window={id}
      data-color={note.color}
      style={{ transform: `translate(${rect.x}px, ${rect.y}px)`, width: rect.w, height: rect.h, zIndex: win.z }}
      onPointerDownCapture={() => windowActions.focus(id)}
      onFocusCapture={() => windowActions.focus(id)}
      className="pointer-events-auto absolute left-0 top-0"
    >
      <div
        className={cx(
          'animate-window flex h-full flex-col overflow-hidden bg-raised transition-shadow',
          compact ? '' : 'rounded-2xl border border-line',
          active ? 'shadow-window-active' : 'shadow-window',
        )}
      >
        <div
          tabIndex={filled ? undefined : 0}
          role="group"
          aria-label={filled ? 'Window controls' : 'Title bar. Arrow keys move the window, Shift and arrow keys resize it.'}
          onKeyDown={onTitleKeyDown}
          className={cx('relative flex h-12 shrink-0 items-center gap-1 border-b border-line pr-2 focus-visible:-outline-offset-2', note.color !== 'none' && 'bg-note', note.color === 'none' && 'bg-field')}
        >
          {/* Drag surface sits behind the buttons, so pressing a button never drags. */}
          <div
            data-drag-handle
            {...gestureProps(null)}
            onDoubleClick={() => !compact && windowActions.toggleMaximize(id)}
            className={cx('absolute inset-0', !filled && 'cursor-grab touch-none active:cursor-grabbing')}
          />
          <div className="pointer-events-none relative flex min-w-0 flex-1 items-center gap-2 pl-4">
            <TypeIcon className="size-4 shrink-0" strokeWidth={2.2} />
            <span className="truncate text-sm font-semibold">{displayTitle(note)}</span>
          </div>
          <SaveStatus state={saveState} onRetry={actions.retrySave} className="relative mr-1" />
          {!note.deleted_at && (
            <IconButton icon={Star} label={note.is_favorite ? 'Remove from favorites' : 'Add to favorites'} aria-pressed={note.is_favorite} filled={note.is_favorite} className="relative" onClick={() => actions.toggleFavorite(id)} />
          )}
          <span className="relative"><NoteMenu note={note} labels={labels} actions={actions} onDeleteForever={onDeleteForever} /></span>
          <span className="relative mx-0.5 h-5 w-px bg-ink/15" />
          <IconButton icon={Minus} label="Minimize" className="relative" onClick={() => windowActions.minimize(id)} />
          {!compact && (
            <IconButton icon={win.maximized ? Copy : Square} label={win.maximized ? 'Restore size' : 'Maximize'} className="relative [&>svg]:size-[15px]" onClick={() => windowActions.toggleMaximize(id)} />
          )}
          <IconButton icon={X} label="Close window" className="relative" onClick={() => windowActions.close(id)} />
        </div>
        <NoteEditor note={note} labels={labels} actions={actions} isNew={isNew} />
      </div>
      {!filled &&
        Object.entries(HANDLES).map(([edge, position]) => (
          <div key={edge} data-resize={edge} {...gestureProps(edge)} className={cx('absolute touch-none', position)} />
        ))}
    </section>
  );
}

export default memo(FloatingNoteWindow);
