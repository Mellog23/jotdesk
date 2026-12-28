import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import IconButton from './IconButton';

/** Native <dialog>: focus trapping and Escape come from the browser. */
export default function Modal({ title, onClose, children, closable = true }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onMouseDown={(event) => event.target === ref.current && onClose()}
      className="animate-pop m-auto w-[min(26rem,calc(100vw-2rem))] rounded-2xl border border-line bg-raised p-0 text-ink shadow-window-active"
    >
      <div className="p-5">
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-lg font-bold tracking-tight">{title}</h2>
          {closable && <IconButton icon={X} label="Close" onClick={onClose} className="-mr-1.5 -mt-1" />}
        </div>
        {children}
      </div>
    </dialog>
  );
}
