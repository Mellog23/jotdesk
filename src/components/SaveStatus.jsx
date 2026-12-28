import { Check, CloudOff, Loader2 } from 'lucide-react';
import { cx } from '../utils/helpers';

/** Saving... / Saved / couldn't save. The error state doubles as a retry button. */
export default function SaveStatus({ state, onRetry, className }) {
  if (state?.status === 'error') {
    return (
      <button
        type="button"
        onClick={onRetry}
        title={`${state.message ?? ''} Your changes are kept in this browser and will be retried automatically.`}
        className={cx('flex items-center gap-1.5 whitespace-nowrap rounded-full bg-danger-soft px-2.5 py-1 text-xs font-semibold text-danger', className)}
      >
        <CloudOff className="size-3.5" /> Not saved · Retry
      </button>
    );
  }
  const saving = state?.status === 'saving';
  return (
    <span
      role="status"
      className={cx(
        'flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold',
        saving ? 'bg-tint text-ink' : 'bg-brand text-white',
        className,
      )}
    >
      {saving ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" strokeWidth={3} />}
      {saving ? 'Saving...' : 'Saved'}
    </span>
  );
}
