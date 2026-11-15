'use client';

export default function GlobalRootError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body style={{ fontFamily: 'system-ui, sans-serif', padding: '2rem', textAlign: 'center', background: '#FAFAF9' }}>
        <div style={{ maxWidth: '400px', margin: '4rem auto', padding: '2rem', background: '#fff', borderRadius: '1rem', border: '1px solid #E4E7EC' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 'bold', marginBottom: '0.5rem', color: '#101828' }}>
            Application Error
          </h2>
          <p style={{ fontSize: '0.875rem', color: '#667085', marginBottom: '1.5rem' }}>
            {error?.message || 'Something unexpected happened.'}
          </p>
          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
            <button
              onClick={() => reset()}
              style={{
                background: '#B93D12',
                color: '#fff',
                border: 'none',
                padding: '0.5rem 1rem',
                borderRadius: '0.5rem',
                cursor: 'pointer',
                fontWeight: 600,
              }}
            >
              Try again
            </button>
            <a
              href="/design"
              style={{
                display: 'inline-block',
                border: '1px solid #D0D5DD',
                padding: '0.5rem 1rem',
                borderRadius: '0.5rem',
                color: '#344054',
                textDecoration: 'none',
                fontWeight: 600,
              }}
            >
              Go to Homes
            </a>
          </div>
        </div>
      </body>
    </html>
  );
}
