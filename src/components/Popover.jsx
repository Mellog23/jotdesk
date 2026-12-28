import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { cx } from '../utils/helpers';

/**
 * A panel anchored to a button. `trigger` receives the props for the button,
 * `children` receives a close function. Rendered at the page root so floating
 * windows can't clip it.
 */
export default function Popover({ trigger, children, className, label }) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState(null);
  const anchor = useRef(null);
  const panel = useRef(null);

  const close = useCallback((returnFocus = true) => {
    setOpen(false);
    setPosition(null);
    if (returnFocus) anchor.current?.focus();
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    const button = anchor.current.getBoundingClientRect();
    const { offsetWidth: w, offsetHeight: h } = panel.current;
    const below = button.bottom + 6;
    const top = below + h > innerHeight - 8 ? Math.max(8, button.top - h - 6) : below;
    const left = Math.min(Math.max(8, button.right - w), innerWidth - w - 8);
    setPosition({ top, left });
  }, [open]);

  useEffect(() => {
    if (!open || !position) return;
    panel.current.querySelector('button, input')?.focus();
  }, [open, position]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event) => {
      if (!panel.current?.contains(event.target) && !anchor.current?.contains(event.target)) close(false);
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        close();
      }
    };
    const onResize = () => close(false);
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('resize', onResize);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('resize', onResize);
    };
  }, [open, close]);

  return (
    <>
      {trigger({
        ref: anchor,
        onClick: () => (open ? close(false) : setOpen(true)),
        'aria-haspopup': 'dialog',
        'aria-expanded': open,
      })}
      {open &&
        createPortal(
          <div
            ref={panel}
            role="dialog"
            aria-label={label}
            style={position ?? { top: 0, left: 0, visibility: 'hidden' }}
            className={cx(
              'animate-pop scroll-thin fixed z-[900] max-h-[calc(100dvh-16px)] overflow-y-auto rounded-xl border border-line bg-raised p-1.5 text-ink shadow-window-active',
              className,
            )}
          >
            {children(close)}
          </div>,
          document.body,
        )}
    </>
  );
}

export function MenuButton({ icon: Icon, children, danger = false, trailing, ...props }) {
  return (
    <button
      type="button"
      className={cx(
        'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm font-medium transition-colors',
        danger ? 'text-danger hover:bg-danger-soft' : 'hover:bg-field',
      )}
      {...props}
    >
      {Icon && <Icon className="size-4 shrink-0" strokeWidth={2} />}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {trailing}
    </button>
  );
}
