import { Moon, Sun } from 'lucide-react';
import { cx } from '../utils/helpers';

export default function ThemeToggle({ theme, onToggle, compact }) {
  const dark = theme === 'dark';
  const Icon = dark ? Moon : Sun;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label="Dark mode"
      title="Dark mode"
      onClick={onToggle}
      className={cx('flex h-10 w-full items-center rounded-lg text-sm font-medium hover:bg-tint', compact ? 'justify-center' : 'gap-3 px-3')}
    >
      <Icon className="size-[18px]" strokeWidth={1.9} />
      {!compact && (
        <>
          <span className="flex-1 text-left">Dark mode</span>
          <span className={cx('flex h-5 w-9 items-center rounded-full p-0.5 transition-colors', dark ? 'bg-brand' : 'bg-[#8b92a6]')}>
            <span className={cx('size-4 rounded-full bg-white transition-transform', dark && 'translate-x-4')} />
          </span>
        </>
      )}
    </button>
  );
}
