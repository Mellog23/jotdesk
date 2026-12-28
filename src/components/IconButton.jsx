import { cx } from '../utils/helpers';

/** Square icon-only button. `label` is both the tooltip and the accessible name. */
export default function IconButton({ icon: Icon, label, active = false, filled = false, className, size = 'size-8', ...props }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      className={cx(
        'grid shrink-0 place-items-center rounded-lg transition-colors hover:bg-tint disabled:opacity-35 disabled:hover:bg-transparent',
        size,
        active ? 'text-brand-ink' : 'text-soft hover:text-ink',
        className,
      )}
      {...props}
    >
      <Icon className={cx('size-[18px]', filled && 'fill-current')} strokeWidth={1.9} />
    </button>
  );
}
