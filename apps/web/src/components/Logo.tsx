
import Link from 'next/link';

export function Logo({ compact }: { compact?: boolean }) {
  return (
    <Link
      href="/"
      className="flex items-center gap-2 text-ink"
      aria-label="GharSaaman Studio home"
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#173D2B] shadow-sm">
        <svg
          width="17"
          height="17"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="2.2"
          strokeLinejoin="round"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M3 11l9-7 9 7v9H3z" />
          <path d="M9 20v-6h6v6" />
        </svg>
      </span>

      {!compact && (
        <span className="font-display text-[17px] font-extrabold text-[#173D2B]">
          GharSaaman
        </span>
      )}
    </Link>
  );
}
