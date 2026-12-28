export default function Logo({ compact = false }) {
  return (
    <span className="flex items-center gap-2.5">
      <svg viewBox="0 0 32 32" className="size-8 shrink-0" aria-hidden="true">
        <rect x="3" y="3" width="19" height="19" rx="5" fill="#A9BDF8" />
        <rect x="9" y="9" width="20" height="20" rx="5" fill="#1C4FDB" />
        <path d="M14 16h10M14 21.5h6" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
      <span className={compact ? 'sr-only' : 'text-lg font-bold tracking-tight'}>Jotdesk</span>
    </span>
  );
}
