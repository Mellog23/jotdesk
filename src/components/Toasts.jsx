import { X } from 'lucide-react';
import { cx } from '../utils/helpers';

export default function Toasts({ toasts, dismiss }) {
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-5 z-[950] flex flex-col items-center gap-2 px-4"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={cx(
            'animate-toast pointer-events-auto flex max-w-md items-center gap-3 rounded-xl py-2.5 pl-4 pr-2 text-sm font-medium shadow-window-active',
            toast.tone === 'error' ? 'bg-[#a32722] text-white' : 'bg-[#14182b] text-white dark:bg-[#eceef5] dark:text-[#14182b]',
          )}
        >
          <span>{toast.message}</span>
          {toast.action && (
            <button
              type="button"
              className="rounded-md px-2 py-1 font-bold underline-offset-2 hover:underline"
              onClick={() => {
                toast.action.run();
                dismiss(toast.id);
              }}
            >
              {toast.action.label}
            </button>
          )}
          <button type="button" aria-label="Dismiss" onClick={() => dismiss(toast.id)} className="rounded-md p-1 opacity-70 hover:opacity-100">
            <X className="size-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
