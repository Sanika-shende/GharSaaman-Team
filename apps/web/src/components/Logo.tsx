import Link from 'next/link';

export function Logo({ compact }: { compact?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2 text-ink" aria-label="GharSaaman Studio home">
      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 11l9-7 9 7v9H3z" />
        </svg>
      </span>
      {!compact && <span className="font-display text-[17px] font-extrabold">GharSaaman</span>}
    </Link>
  );
}
