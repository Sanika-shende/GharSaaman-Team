'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { Button } from '@/components/ui';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Unhandled app error:', error);
  }, [error]);

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
      <div className="mx-auto max-w-md rounded-2xl border border-line bg-white p-6 shadow-sm">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-brand/10 text-brand text-2xl font-bold">
          !
        </div>
        <h2 className="mb-2 font-display text-xl font-bold text-ink">Something went wrong</h2>
        <p className="mb-6 text-sm text-ink-3">
          {error?.message || 'An unexpected error occurred while loading this view.'}
        </p>
        <div className="flex flex-col sm:flex-row gap-2 justify-center">
          <Button onClick={() => reset()} size="sm">
            Try again
          </Button>
          <Link
            href="/design"
            className="inline-flex h-9 items-center justify-center rounded-xl border border-line-2 px-4 text-sm font-semibold text-ink hover:bg-canvas"
          >
            Back to homes
          </Link>
        </div>
      </div>
    </div>
  );
}
